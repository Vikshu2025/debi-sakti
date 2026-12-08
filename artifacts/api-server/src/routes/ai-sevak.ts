import express, { Router, type ErrorRequestHandler } from 'express';
import { createHmac, randomBytes } from 'node:crypto';
import { answerQuestion, SevakBudget, validateInput } from '../lib/sevak-service';
import { configured, loadSevakConfig, researchConfigured, type SevakConfig } from '../lib/sevak-providers';

export function createSevakRouter(options: {config?:()=>SevakConfig;answer?:typeof answerQuestion;budget?:SevakBudget} = {}) {
  const router = Router(), salt = randomBytes(32);
  const config = options.config || loadSevakConfig, answer = options.answer || answerQuestion;
  const budget = options.budget || new SevakBudget();
  router.use((_req,res,next)=>{res.set('Cache-Control','no-store').set('X-Content-Type-Options','nosniff');next();});
  router.get('/',(_req,res)=>{
    const c=config();
    res.json({enabled:configured(c),researchEnabled:researchConfigured(c),
      message:configured(c) ? 'AI informational help only. No accounts or transactions. Do not share personal details.'
        : 'AI Sevak is not configured. No answer has been generated. Please try later.'});
  });
  router.post('/',(req,res,next)=>{
    if(req.get('sec-fetch-site')==='cross-site' || !req.is('application/json')) {
      res.status(400).json({message:'Use the AI Sevak help desk with JSON.'});return;
    }
    if(!configured(config())) {res.status(503).json({message:'AI Sevak is not configured. No answer generated.'});return;}
    next();
  },express.json({limit:'20kb',strict:true,inflate:false}),async(req,res)=>{
    const input=validateInput(req.body);
    if(!input) {res.status(400).json({message:'Check the question, language and conversation length.'});return;}
    // Do not trust arbitrary forwarded IPs or retain raw network identifiers.
    const peer=createHmac('sha256',salt).update(req.socket.remoteAddress || 'unknown').digest('hex');
    if(!budget.acquire(peer)) {res.set('Retry-After','600').status(429).json({message:'AI Sevak request limit reached. Please try later.'});return;}
    try {res.json(await answer(input,config()));}
    catch {res.status(503).json({message:'AI Sevak could not safely complete this answer. No action was taken. Please try later.'});}
    finally {budget.release();}
  });
  const parseError: ErrorRequestHandler=(error,_req,res,_next)=>{
    res.status(error?.type==='entity.too.large'?413:400).json({message:'Request could not be read or was too large.'});
  };
  router.use(parseError);
  router.all('/',(_req,res)=>{res.set('Allow','GET, POST').status(405).json({message:'Method not available.'});});
  return router;
}
