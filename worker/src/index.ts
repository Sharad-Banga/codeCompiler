import { Redis } from '@upstash/redis'

import dotenv from "dotenv";
import { Job } from './db.js';
dotenv.config();


const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

while (true) {
  const jobId = await redis.rpop("submission-queue");

  if (!jobId) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    continue;
  }

  console.log("Processing:", jobId);

  const job = await Job.findById(jobId);
  
  
  
}