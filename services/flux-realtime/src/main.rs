use std::{net::SocketAddr, sync::Arc};

use axum::{extract::ws::{Message, WebSocket, WebSocketUpgrade}, routing::get, Router};
use tokio::sync::broadcast;
use tracing::{info, Level};
use futures_util::StreamExt;

#[derive(Clone)]
struct AppState {
    broadcaster: broadcast::Sender<String>,
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt().with_max_level(Level::INFO).init();

    let (tx, _rx) = broadcast::channel(1024);
    let state = Arc::new(AppState { broadcaster: tx });

    let app = Router::new()
        .route("/", get(|| async { "flux realtime" }))
        .route("/ws", get(|ws: WebSocketUpgrade, state: axum::extract::State<Arc<AppState>>| async move {
            ws.on_upgrade(|socket| handle_socket(socket, state))
        }))
        .with_state(state);

    let addr: SocketAddr = "0.0.0.0:4400".parse().unwrap();
    info!("listening", ?addr);
    axum::Server::bind(&addr)
        .serve(app.into_make_service())
        .await
        .unwrap();
}

async fn handle_socket(stream: WebSocket, state: Arc<AppState>) {
    let (mut sender, mut receiver) = stream.split();
    let mut rx = state.broadcaster.subscribe();
    let mut tx = state.broadcaster.clone();

    let send_task = tokio::spawn(async move {
        while let Ok(msg) = rx.recv().await {
            if sender.send(Message::Text(msg)).await.is_err() {
                break;
            }
        }
    });

    let recv_task = tokio::spawn(async move {
        while let Some(Ok(Message::Text(msg))) = receiver.next().await {
            let _ = tx.send(msg);
        }
    });

    tokio::select! {
        _ = send_task => {}
        _ = recv_task => {}
    }
}