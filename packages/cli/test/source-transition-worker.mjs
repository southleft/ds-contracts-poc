import fs from 'node:fs';import {commitSourceTransition} from '../src/roundtrip/source-transition.mjs';
const {directory,digest,context}=JSON.parse(fs.readFileSync(process.argv[2]));
const result=commitSourceTransition(directory,digest,context,at=>{if(at===process.argv[3])process.kill(process.pid,'SIGKILL');});
process.stdout.write(JSON.stringify({status:result.status,writes:result.writes,replayed:result.replayed}));
