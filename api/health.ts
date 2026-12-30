import { getHealthStatus } from '../server/interpreter.ts';

interface MiniResponse {
  status: (code: number) => MiniResponse;
  json: (body: unknown) => void;
}

export default function handler(_req: unknown, res: MiniResponse) {
  res.status(200).json(getHealthStatus());
}
