export interface Message {
  id: string;
  type: string;
  payload: any;
  timestamp: Date;
  correlationId?: string;
}

export interface ServiceEvent {
  service: string;
  event: string;
  data: any;
  timestamp: Date;
}

