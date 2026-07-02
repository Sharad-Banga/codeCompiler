import { Redis } from '@upstash/redis'
import { Sandbox } from 'e2b'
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

  else{
    console.log("Processing:", jobId);

    const job = await Job.findById(jobId);
    
    const sandbox = await Sandbox.create() // Needs E2B_API_KEY environment variable
    
    console.log("object",job)
    let result = null;

    try{
        switch (job?.language) {
          case "js":
            const wrappedCode = `
              const fs = require("fs");
              const data = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
              let index = 0;
              function input() {
                return data[index++];
              }
              ${job.code}
            `;
            await sandbox.files.write("main.js", wrappedCode);
            result = await sandbox.commands.run(
              `printf '%s' '${job.stdin}' | node main.js`
            );
            break;

          case "python":
            await sandbox.files.write("main.py", job.code);
            result = await sandbox.commands.run(
              `printf '%s' '${job.stdin}' | python3 main.py`
            );
            break;

          case "cpp":
            await sandbox.files.write("main.cpp", job.code);
            await sandbox.commands.run("g++ main.cpp -o main");
            result = await sandbox.commands.run(
              `printf '%s' '${job.stdin}' | ./main`
            );
            break;
        }
      console.log("resss  :",result)

      await Job.updateOne({_id :jobId},{
        stdout : result?.stdout,
        stderr : result?.stderr,
        status : "completed"
      })

    }
    catch (e: any) {
      console.error("Error:", e);

      await Job.updateOne(
        { _id: jobId },
        {
          stderr:
            e?.result?.stderr ??
            e?.stderr ??
            e?.message ??
            "Unknown error",
          status: "failed",
        }
      );
    }
    finally {
      await sandbox.kill();
    }
  }
}