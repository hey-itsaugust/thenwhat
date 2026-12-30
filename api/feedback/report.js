import {vercelFeedback} from '../../worker/vercel-feedback.js';
export default {fetch:vercelFeedback('/api/feedback/report')};
