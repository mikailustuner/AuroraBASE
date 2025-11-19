export interface ServiceInfo {
  name: string;
  url: string;
  port: number;
  health: string;
  version?: string;
}

export class ServiceDiscovery {
  private services = new Map<string, ServiceInfo>();

  register(service: ServiceInfo): void {
    this.services.set(service.name, service);
  }

  get(name: string): ServiceInfo | undefined {
    return this.services.get(name);
  }

  getAll(): ServiceInfo[] {
    return Array.from(this.services.values());
  }

  unregister(name: string): void {
    this.services.delete(name);
  }

  // Docker Compose service discovery
  getServiceUrl(serviceName: string, port: number, protocol: string = 'http'): string {
    // In Docker Compose, services are accessible by their service name
    return `${protocol}://${serviceName}:${port}`;
  }
}

