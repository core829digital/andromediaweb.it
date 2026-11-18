import { cronJobs } from "convex/server";
import { anyApi } from "convex/server";

/**
 * Ogni minuto controlla le campagne programmate il cui orario è arrivato
 * e ne avvia l'invio a lotti. Latenza massima rispetto all'orario scelto: 1 minuto.
 */
const crons = cronJobs();

crons.interval("newsletter-dispatch", { minutes: 1 }, anyApi.newsletter.dispatchDue, {});

export default crons;
