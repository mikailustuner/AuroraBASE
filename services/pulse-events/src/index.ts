import './instrumentation';
import { Kafka } from 'kafkajs';
import Fastify from 'fastify';
import axios from 'axios';
import { z } from 'zod';

const projectSlug = process.env.PROJECT_SLUG || 'default';
const kafkaBrokers = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');

const kafka = new Kafka({
  clientId: `pulse-events-${projectSlug}`,
  brokers: kafkaBrokers,
});

const producer = kafka.producer();
const consumer = kafka.consumer({ groupId: `pulse-events-${projectSlug}` });

const eventSchema = z.object({
  type: z.string(),
  payload: z.record(z.any()),
  webhookUrl: z.string().url().optional(),
});

const fastify = Fastify({ logger: true });

fastify.get('/health', async () => {
  return { status: 'ok' };
});

fastify.post('/events', async (request, reply) => {
  const event = eventSchema.parse(request.body);
  const topic = `aurora.${projectSlug}.${event.type}`;

  await producer.send({
    topic,
    messages: [
      {
        key: event.type,
        value: JSON.stringify(event.payload),
        headers: {
          'event-type': event.type,
          'project-slug': projectSlug,
        },
      },
    ],
  });

  return { success: true, topic };
});

async function processEvents() {
  await consumer.subscribe({ topic: `aurora.${projectSlug}.*`, fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      try {
        const payload = JSON.parse(message.value?.toString() || '{}');
        const eventType = message.headers?.['event-type']?.toString();

        console.log(`Processing event: ${eventType} from ${topic}`);

        const webhookUrl = payload.webhookUrl;
        if (webhookUrl) {
          try {
            await axios.post(webhookUrl, {
              type: eventType,
              payload,
              timestamp: new Date().toISOString(),
            });
          } catch (err) {
            console.error(`Webhook delivery failed: ${webhookUrl}`, err);
            await producer.send({
              topic: `aurora.${projectSlug}.dlq`,
              messages: [
                {
                  key: eventType,
                  value: JSON.stringify({ originalTopic: topic, payload, error: String(err) }),
                },
              ],
            });
          }
        }
      } catch (err) {
        console.error('Event processing error:', err);
      }
    },
  });
}

const start = async () => {
  await producer.connect();
  await consumer.connect();
  await processEvents();

  const port = parseInt(process.env.PORT || '4500', 10);
  await fastify.listen({ port, host: '0.0.0.0' });
  console.log(`Pulse Events listening on port ${port}`);
};

start().catch(console.error);

process.on('SIGTERM', async () => {
  await producer.disconnect();
  await consumer.disconnect();
  await fastify.close();
});

