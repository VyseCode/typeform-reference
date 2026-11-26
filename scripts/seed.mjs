import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(here, "..", ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
}

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/typeform_ref";
const dbName = new URL(uri).pathname.replace(/^\//, "").split("?")[0];
if (!dbName || dbName !== "typeform_ref") {
  throw new Error(`Refusing to seed database "${dbName}" (expected typeform_ref)`);
}

const oid = (n) => BigInt(n).toString(16).padStart(24, "0");
const id = (n) => new mongoose.Types.ObjectId(oid(n));
const at = (day, hour = 9) =>
  new Date(Date.UTC(2026, 0, 1 + day, hour, 15, 0));

await mongoose.connect(uri, { maxPoolSize: 5 });
const db = mongoose.connection.db;
await db.dropDatabase();

const passwordHash = await bcrypt.hash("password123", 10);

const users = [
  { _id: id(1), name: "Maya Chen", email: "maya@example.com", password: passwordHash, createdAt: at(2), updatedAt: at(2) },
  { _id: id(2), name: "Jonas Reed", email: "jonas@example.com", password: passwordHash, createdAt: at(3), updatedAt: at(3) },
  { _id: id(3), name: "Priya Nair", email: "priya@example.com", password: passwordHash, createdAt: at(4), updatedAt: at(4) },
];

const theme = { accent: "#e4573d", display: "serif" };
const settings = { oneQuestionAtATime: true, progressBar: true, showQuestionNumbers: false };
const forms = [
  { _id: id(11), owner: id(1), title: "Customer feedback — Q3 2026", description: "Help us understand how the product is working for you. Six short questions, about two minutes.", theme, settings, status: "published", publicSlug: "customer-feedback-q3-2026-a1b2c3", publishedAt: at(10), createdAt: at(5), updatedAt: at(10) },
  { _id: id(12), owner: id(1), title: "Design meetup registration", description: "Reserve your seat for an evening of design systems, prototyping and good conversation.", theme: { accent: "#2f6f62", display: "serif" }, settings, status: "published", publicSlug: "design-meetup-registration-d4e5f6", publishedAt: at(12), createdAt: at(6), updatedAt: at(12) },
  { _id: id(13), owner: id(1), title: "Team pulse check", description: "A quick, private check-in for the product team.", theme, settings, status: "draft", publicSlug: "team-pulse-check-g7h8i9", publishedAt: null, createdAt: at(14), updatedAt: at(14) },
  { _id: id(14), owner: id(2), title: "Product waitlist", description: "Be first to hear when the next beta opens.", theme: { accent: "#3b6ea8", display: "sans" }, settings: { ...settings, showQuestionNumbers: true }, status: "published", publicSlug: "product-waitlist-j1k2l3", publishedAt: at(15), createdAt: at(13), updatedAt: at(15) },
  { _id: id(15), owner: id(3), title: "New hire onboarding", description: "Everything we need before your first day.", theme, settings, status: "closed", publicSlug: "new-hire-onboarding-m4n5o6", publishedAt: at(8), createdAt: at(7), updatedAt: at(20) },
  { _id: id(16), owner: id(1), title: "Untitled survey", description: "", theme, settings, status: "draft", publicSlug: "untitled-survey-p7q8r9", publishedAt: null, createdAt: at(21), updatedAt: at(21) },
];

[214, 88, 0, 47, 19, 0].forEach((views, index) => {
  forms[index].viewsCount = views;
});

function q(n, form, type, title, order, extra = {}) {
  return {
    _id: id(n), form, type, title,
    description: extra.description ?? "",
    required: extra.required ?? false,
    options: extra.options ?? [],
    ratingMax: extra.ratingMax ?? 5,
    order,
    logic: extra.logic ?? null,
    createdAt: at(6 + Math.floor(n / 10)),
    updatedAt: at(6 + Math.floor(n / 10)),
  };
}

const questions = [
  q(101, id(11), "single_choice", "How was your overall experience?", 0, { required: true, options: ["Excellent", "Good", "Fair", "Poor"] }),
  q(102, id(11), "long_text", "What worked well for you?", 1, { description: "Be as specific as you like." }),
  q(103, id(11), "long_text", "Where did we fall short?", 2, { logic: { questionId: oid(101), operator: "equals", value: "Poor", action: "show" } }),
  q(104, id(11), "email", "Can we follow up by email?", 3, { description: "Optional — only if you want a reply." }),
  q(105, id(11), "rating", "How likely are you to recommend us?", 4, { required: true, ratingMax: 10 }),
  q(106, id(11), "date", "When did you first try the product?", 5),

  q(201, id(12), "short_text", "What should we call you?", 0, { required: true }),
  q(202, id(12), "email", "Email address", 1, { required: true, description: "We send the ticket here." }),
  q(203, id(12), "single_choice", "Any dietary requirements?", 2, { options: ["None", "Vegetarian", "Vegan", "Gluten-free"] }),
  q(204, id(12), "multiple_choice", "Which sessions interest you?", 3, { options: ["Design systems", "Prototyping", "Accessibility", "Careers"] }),
  q(205, id(12), "number", "How many years have you been designing?", 4),

  q(301, id(13), "single_choice", "How is your week going?", 0, { required: true, options: ["Great", "Okay", "Rough"] }),
  q(302, id(13), "long_text", "What is weighing on you?", 1, { logic: { questionId: oid(301), operator: "equals", value: "Rough", action: "show" } }),
  q(303, id(13), "rating", "How supported do you feel?", 2, { ratingMax: 5 }),

  q(401, id(14), "short_text", "Your name", 0, { required: true }),
  q(402, id(14), "email", "Work email", 1, { required: true }),
  q(403, id(14), "single_choice", "What best describes your role?", 2, { options: ["Designer", "Engineer", "Founder", "Student"] }),
];

const closedQuestions = [
  q(501, id(15), "short_text", "Full name", 0, { required: true }),
  q(502, id(15), "date", "Start date", 1),
  q(503, id(15), "multiple_choice", "Which tools do you need?", 2, { options: ["Laptop", "Monitor", "VPN", "Design license"] }),
  q(504, id(15), "long_text", "Anything we should know?", 3),
];

const answer = (n, questionId, value, day) => ({
  questionId: oid(questionId), value, answeredAt: at(day + 1, 10),
});

function response(n, form, sessionId, answers, status, day) {
  return {
    _id: id(n), form, sessionId, answers,
    status,
    startedAt: at(day, 9),
    completedAt: status === "complete" ? at(day, 10) : null,
    createdAt: at(day, 9),
    updatedAt: at(day, 10),
  };
}

const responses = [
  response(1001, id(11), "sess-nora-1001", [
    answer(1, 101, "Excellent", 11), answer(2, 102, "Onboarding was clear and setup took minutes.", 11),
    answer(3, 104, "nora@lumen.io", 11), answer(4, 105, 9, 11), answer(5, 106, "2025-11-04", 11),
  ], "complete", 11),
  response(1002, id(11), "sess-tomas-1002", [
    answer(1, 101, "Good", 11), answer(2, 102, "The templates saved our team a lot of time.", 11),
    answer(3, 105, 8, 11), answer(4, 106, "2026-01-17", 11),
  ], "complete", 11),
  response(1003, id(11), "sess-ines-1003", [
    answer(1, 101, "Poor", 12), answer(2, 102, "Support took three days to reply.", 12),
    answer(3, 103, "We needed faster responses during rollout.", 12), answer(4, 105, 4, 12), answer(5, 106, "2026-02-02", 12),
  ], "complete", 12),
  response(1004, id(11), "sess-omar-1004", [
    answer(1, 101, "Fair", 12), answer(2, 102, "Solid basics, but the CSV export is missing fields.", 12),
    answer(3, 105, 6, 12), answer(4, 106, "2026-03-11", 12),
  ], "complete", 12),
  response(1005, id(11), "sess-eli-1005", [
    answer(1, 101, "Excellent", 13), answer(2, 102, "Beautiful interface and thoughtful defaults.", 13),
    answer(3, 104, "eli@branchstudio.co", 13), answer(4, 105, 10, 13), answer(5, 106, "2026-04-21", 13),
  ], "complete", 13),
  response(1006, id(11), "sess-ada-1006", [
    answer(1, 101, "Good", 13), answer(2, 102, "Simple and quick to finish.", 13), answer(3, 105, 7, 13),
  ], "complete", 13),
  response(1007, id(11), "sess-visitor-1007", [
    answer(1, 101, "Good", 14), answer(2, 102, "So far so good.", 14),
  ], "partial", 14),
  response(1008, id(11), "sess-visitor-1008", [answer(1, 101, "Excellent", 14)], "partial", 14),

  response(1101, id(12), "sess-rhea-1101", [
    answer(1, 201, "Rhea Kapoor", 13), answer(2, 202, "rhea@fieldwork.studio", 13),
    answer(3, 203, "Vegetarian", 13), answer(4, 204, ["Design systems", "Accessibility"], 13), answer(5, 205, 7, 13),
  ], "complete", 13),
  response(1102, id(12), "sess-luca-1102", [
    answer(1, 201, "Luca Moretti", 13), answer(2, 202, "luca@northline.dev", 13),
    answer(3, 203, "None", 13), answer(4, 204, ["Prototyping"], 13), answer(5, 205, 4, 13),
  ], "complete", 13),
  response(1103, id(12), "sess-hana-1103", [
    answer(1, 201, "Hana Sato", 13), answer(2, 202, "hana@paperkite.jp", 13),
    answer(4, 204, ["Design systems", "Careers"], 13), answer(5, 205, 11, 13),
  ], "complete", 13),
  response(1104, id(12), "sess-felix-1104", [
    answer(1, 201, "Felix Braun", 13), answer(2, 202, "felix@atlasworks.de", 13),
    answer(3, 203, "Vegan", 13), answer(4, 204, ["Accessibility"], 13), answer(5, 205, 2, 13),
  ], "complete", 13),
  response(1105, id(12), "sess-anon-1105", [answer(1, 201, "June", 14)], "partial", 14),

  response(1201, id(14), "sess-mira-1201", [
    answer(1, 401, "Mira Das", 16), answer(2, 402, "mira@brightlab.io", 16), answer(3, 403, "Designer", 16),
  ], "complete", 16),
  response(1202, id(14), "sess-noah-1202", [
    answer(1, 401, "Noah Williams", 16), answer(2, 402, "noah@stackforge.dev", 16), answer(3, 403, "Engineer", 16),
  ], "complete", 16),
  response(1203, id(14), "sess-zoe-1203", [
    answer(1, 401, "Zoe Martin", 17), answer(2, 402, "zoe@formandco.com", 17), answer(3, 403, "Founder", 17),
  ], "complete", 17),

  response(1301, id(15), "sess-ava-1301", [
    answer(1, 501, "Ava Thompson", 8), answer(2, 502, "2026-03-02", 8),
    answer(3, 503, ["Laptop", "VPN", "Design license"], 8), answer(4, 504, "I work best in the quiet room.", 8),
  ], "complete", 8),
  response(1302, id(15), "sess-kai-1302", [
    answer(1, 501, "Kai Nguyen", 9), answer(2, 502, "2026-03-16", 9), answer(3, 503, ["Laptop", "Monitor"], 9),
  ], "complete", 9),
];

const notifications = [
  { _id: id(1401), form: id(11), kind: "email", label: "Response notification (local)", message: "New completed response for “Customer feedback — Q3 2026”", detail: "5 answers · session sess-1001 · 2026-01-12T10:15:00.000Z", createdAt: at(11, 10) },
  { _id: id(1402), form: id(11), kind: "webhook", label: "response.completed (local)", message: "Webhook event “response.completed” queued for “Customer feedback — Q3 2026”", detail: "{\"type\":\"response.completed\"}", createdAt: at(11, 10) },
  { _id: id(1403), form: id(12), kind: "email", label: "Response notification (local)", message: "New completed response for “Design meetup registration”", detail: "5 answers · session sess-1101 · 2026-01-13T10:15:00.000Z", createdAt: at(13, 10) },
  { _id: id(1404), form: id(14), kind: "webhook", label: "form.published (local)", message: "Webhook event “form.published” queued for “Product waitlist”", detail: "{\"type\":\"form.published\"}", createdAt: at(15, 9) },
];

await db.collection("users").insertMany(users);
await db.collection("forms").insertMany(forms);
await db.collection("questions").insertMany([...questions, ...closedQuestions]);
await db.collection("responses").insertMany(responses);
await db.collection("notifications").insertMany(notifications);

await db.collection("users").createIndex({ email: 1 }, { unique: true });
await db.collection("forms").createIndex({ publicSlug: 1 }, { unique: true });
await db.collection("forms").createIndex({ owner: 1, updatedAt: -1 });
await db.collection("forms").createIndex({ status: 1 });
await db.collection("questions").createIndex({ form: 1, order: 1 }, { unique: true });
await db.collection("responses").createIndex({ form: 1, sessionId: 1 }, { unique: true });
await db.collection("responses").createIndex({ form: 1, startedAt: -1 });
await db.collection("responses").createIndex({ form: 1, status: 1 });
await db.collection("notifications").createIndex({ form: 1, createdAt: -1 });

console.log(
  JSON.stringify({
    database: dbName,
    users: users.length,
    forms: forms.length,
    questions: questions.length + closedQuestions.length,
    responses: responses.length,
    notifications: notifications.length,
  }),
);

await mongoose.disconnect();
