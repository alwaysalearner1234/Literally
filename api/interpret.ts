import { runInterpretRequest, type InterpretRequestBody } from '../server/interpreter.ts';

interface MiniRequest {
  method?: string;
  body?: unknown;
}

interface MiniResponse {
  status: (code: number) => MiniResponse;
  json: (body: unknown) => void;
}

export default async function handler(req: MiniRequest, res: MiniResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let parsedBody: InterpretRequestBody = {};
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as InterpretRequestBody;
    } catch {
      res.status(400).json({ error: 'Invalid JSON body.' });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as InterpretRequestBody;
  }

  const result = await runInterpretRequest(parsedBody);
  res.status(result.status).json(result.data);
}
