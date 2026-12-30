import {vercelTelemetry} from '../../worker/vercel-telemetry.js';
export default {fetch:vercelTelemetry('/api/telemetry/report')};
