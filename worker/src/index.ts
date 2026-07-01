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
            await sandbox.files.write("main.js", job.code);
            result = await sandbox.commands.run("node main.js");
            break;

          case "python":
            await sandbox.files.write("main.py", job.code);
            result = await sandbox.commands.run("python3 main.py");
            break;

          case "cpp":
            await sandbox.files.write("main.cpp", job.code);
            await sandbox.commands.run("g++ main.cpp -o main");
            result = await sandbox.commands.run("./main");
            break;
        }
      console.log("resss  :",result)

      await Job.updateOne({_id :jobId},{
        stdout : result?.stdout,
        stderr : result?.stderr,
        status : "completed"
      })

    }
    catch(e:any){
      console.log("eeeeeeeeeeee",e.result["stderr"])

      await Job.updateOne({_id :jobId},{
        stderr : e.result["stderr"],
        status : "failed"
      })
    }



  }
}