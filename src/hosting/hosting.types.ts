export interface HostingResourceProfile {
  cpuMilli: number;
  memoryMiB: number;
  storageMiB: number;
  maxProcesses: number;
  egressAllowlist: string[];
  nonRoot: true;
  readOnlyRootFilesystem: true;
  allowPrivilegeEscalation: false;
  droppedCapabilities: ['ALL'];
  metadataEndpointsDenied: true;
}
