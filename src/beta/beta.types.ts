export type LaunchGateStatus = 'PASS' | 'WARN' | 'BLOCKED' | 'DEFERRED';

export interface LaunchGate {
  key: string;
  title: string;
  status: LaunchGateStatus;
  blocking: boolean;
  evidence: string;
}
