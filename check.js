const { z } = require("zod");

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

const good = {
  name: "Nadia",
  skills: ["Python", "SQL"],
  years_experience: 3,
  contact: { email: "nadia@mail.com", phone: null },
  summary: "Data analyst with over 3 years of experience.",
};

const bad = {
  name: "Nadia",
  skills: "Python, SQL",
  years_experience: "3+ years",
  contact: { email: "nadia@mail.com" },
  summary: "Data analyst.",
};

console.log(Candidate.safeParse(good).success);

const result = Candidate.safeParse(bad);
console.log(result.success);
console.log(z.prettifyError(result.error));

Candidate.parse(bad);