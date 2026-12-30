import * as pdf from '../dist/guide-pdf.js';
import {guideData} from '../scripts/guide-data.mjs';
import {createGuideHandler} from './guide-handler.js';
// A serverless instance caches the finite, publicly curated route set.
let handler;
export function nodeGuide(request){
  handler??=createGuideHandler(guideData(),pdf);
  return handler(request)??new Response('Guide not found',{status:404});
}
