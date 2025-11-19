import { connect, NatsConnection, JSONCodec, StringCodec } from 'nats';
import { Message, ServiceEvent } from './types';

export class NATSClient {
  private connection: NatsConnection | null = null;
  private jsonCodec = JSONCodec();
  private stringCodec = StringCodec();

  async connect(url: string): Promise<void> {
    if (this.connection) {
      return;
    }

    this.connection = await connect({ servers: url });
  }

  async disconnect(): Promise<void> {
    if (this.connection) {
      await this.connection.close();
      this.connection = null;
    }
  }

  async publish(subject: string, data: any): Promise<void> {
    if (!this.connection) {
      throw new Error('NATS connection not established');
    }

    const payload = this.jsonCodec.encode(data);
    this.connection.publish(subject, payload);
  }

  async subscribe(subject: string, callback: (data: any) => void): Promise<void> {
    if (!this.connection) {
      throw new Error('NATS connection not established');
    }

    const subscription = this.connection.subscribe(subject);
    
    (async () => {
      for await (const msg of subscription) {
        const data = this.jsonCodec.decode(msg.data);
        callback(data);
      }
    })();
  }

  async request(subject: string, data: any, timeout = 5000): Promise<any> {
    if (!this.connection) {
      throw new Error('NATS connection not established');
    }

    const payload = this.jsonCodec.encode(data);
    const response = await this.connection.request(subject, payload, { timeout });
    return this.jsonCodec.decode(response.data);
  }

  isConnected(): boolean {
    return this.connection !== null && !this.connection.isClosed();
  }
}

