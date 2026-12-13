import assert from 'node:assert/strict';
import { test } from 'node:test';
import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { createLeadChatStream } from './chat-stream';

test('synthetic supplier chat streams a reply after updating the lead', async () => {
  const usage = {
    inputTokens: {
      total: 10,
      noCache: 10,
      cacheRead: undefined,
      cacheWrite: undefined
    },
    outputTokens: { total: 5, text: 5, reasoning: undefined }
  };
  const model = new MockLanguageModelV4({
    doStream: [
      {
        stream: simulateReadableStream({
          chunks: [
            {
              type: 'tool-call',
              toolCallId: 'call-1',
              toolName: 'saveOrUpdateLead',
              input:
                '{"visitorType":"SUPPLIER","interest":"Supplier onboarding"}'
            },
            {
              type: 'finish',
              finishReason: { unified: 'tool-calls', raw: undefined },
              usage
            }
          ]
        })
      },
      {
        stream: simulateReadableStream({
          chunks: [
            { type: 'text-start', id: 'text-1' },
            {
              type: 'text-delta',
              id: 'text-1',
              delta: 'Thanks! What services do you offer?'
            },
            { type: 'text-end', id: 'text-1' },
            {
              type: 'finish',
              finishReason: { unified: 'stop', raw: undefined },
              usage
            }
          ]
        })
      }
    ]
  });
  let captured: unknown;
  const result = createLeadChatStream(
    model,
    [{ role: 'user', content: 'I want to register as a supplier.' }],
    async (details) => {
      captured = details;
      return true;
    }
  );
  assert.equal(await result.text, 'Thanks! What services do you offer?');
  assert.deepEqual(captured, {
    visitorType: 'SUPPLIER',
    interest: 'Supplier onboarding'
  });
  assert.equal(model.doStreamCalls.length, 2);
});
