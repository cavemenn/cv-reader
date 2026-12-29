require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { z } = require("zod");

const app = express();
app.use(cors());
app.use(express.json());

const AI_URL = "https://api.groq.com/openai/v1/chat/completions";
const AI_KEY = process.env.GROQ_API_KEY;
const AI_MODEL = "openai/gpt-oss-120b";

const Candidate = z.object({
  name: z.string(),
  skills: z.array(z.string()).describe("Technical and work skills named in the CV"),
  years_experience: z.number().int().min(0).describe("Whole years of paid work, 0 if none"),
  contact: z.object({
    email: z.string().nullable(),
    phone: z.string().nullable(),
  }),
  summary: z.string().describe("One sentence about the candidate"),
});

app.post("/api/read-cv", async (req, res) => {
  const response = await fetch(AI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${AI_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: AI_MODEL,
      messages: [
        { role: "system", content: "Read the CV and fill in the candidate profile. Only use facts written in the CV." },
        { role: "user", content: req.body.cv },
      ],
      max_completion_tokens: 1000,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "candidate",
          strict: true,
          schema: z.toJSONSchema(Candidate),
        },
      },
    }),
  });

  if (!response.ok) {
    return res.status(502).json({ error: "The AI couldn't answer, try again" });
  }
  const data = await response.json();

  let reply;
  try {
    reply = JSON.parse(data.choices[0].message.content);
  } catch {
    return res.status(502).json({ error: "The AI reply was not valid JSON" });
  }

  const result = Candidate.safeParse(reply);
  if (!result.success) {
    console.log(z.prettifyError(result.error));
    return res.status(502).json({ error: "The AI reply did not match the candidate profile" });
  }

  const candidate = result.data;
  if (candidate.skills.length === 0) {
    return res.status(400).json({ error: "No skills found. Is this a CV?" });
  }
  const phone = candidate.contact.phone === null ? "not given" : candidate.contact.phone;
  console.log(`${candidate.name}: ${candidate.skills.length} skills, ${candidate.years_experience} years, phone ${phone}`);
  res.json(candidate);
});

app.listen(3000, () => console.log("Server on port 3000"));