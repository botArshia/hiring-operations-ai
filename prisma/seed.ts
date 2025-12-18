import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Workspace settings singleton
  await prisma.workspaceSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      orgName: "Startup",
      defaultTimezone: "Asia/Kolkata",
      defaultPrimaryLocation: "Bangalore, India",
    },
  });

  // Email templates
  const templates = [
    {
      key: "clarification_followup",
      name: "Clarification follow-up",
      subject: "Quick clarifications about your application to {{jobTitle}} at {{company}}",
      body:
        "Hi {{name}},\n\nThanks for applying to {{company}}. Before we move ahead for the {{jobTitle}} role, could you share a few quick details?\n\n{{clarificationLink}}\n\nWe appreciate the time you're putting in. If you have questions, reply here and we'll respond soon.\n\n— {{hiringManagerName}} on behalf of the Startup team",
    },
    {
      key: "rejection_cv",
      name: "Rejection – CV stage",
      subject: "Your application to {{company}}",
      body:
        "Hi {{name}},\n\nThank you for applying to {{company}} for the {{jobTitle}} role. We reviewed your profile carefully but won’t be moving forward at this time.\n\nWe appreciate your interest and the effort you put into your application.\n\n— Talent team at {{company}}",
    },
    {
      key: "rejection_interview",
      name: "Rejection – after interview",
      subject: "Update on your interviews with {{company}}",
      body:
        "Hi {{name}},\n\nThank you for speaking with us about the {{jobTitle}} role. After reviewing feedback from the team, we won’t be moving ahead to the next stage.\n\nWe’re grateful for your time and wish you the best in your search.\n\n— Talent team at {{company}}",
    },
    {
      key: "reminder_clarification",
      name: "Reminder – unanswered clarification",
      subject: "Gentle reminder: quick clarifications for {{jobTitle}} at {{company}}",
      body:
        "Hi {{name}},\n\nJust checking in on the clarifications we sent for the {{jobTitle}} role at {{company}}. If you have a minute, please share your answers so we can keep things moving.\n\n{{clarificationLink}}\n\nThanks for your time!\n\n— Startup hiring team",
    },
  ];

  for (const tpl of templates) {
    await prisma.emailTemplate.upsert({
      where: { key: tpl.key },
      update: { name: tpl.name, subject: tpl.subject, body: tpl.body },
      create: tpl,
    });
  }

  // Demo jobs - find existing or create new
  let jobA = await prisma.job.findFirst({ where: { title: "Backend Engineer" } });
  if (!jobA) {
    jobA = await prisma.job.create({
      data: {
        title: "Backend Engineer",
        department: "Engineering",
        location: "Bangalore",
        workMode: "Hybrid",
        employmentType: "Full-time",
        status: "open",
        hardCriteria: { minYearsExperience: 3, requiredSkills: ["Java", "SQL"] },
        softCriteria: { preferredDomains: ["Fintech"], educationPreference: "No preference" },
        niceToHave: { bonusSkills: ["Distributed systems"] },
        sourceWeights: { referral: 1.2, direct: 1, jobBoard: 0.8 },
        targetShortlistSize: 10,
      },
    });
  }

  let jobB = await prisma.job.findFirst({ where: { title: "Product Designer" } });
  if (!jobB) {
    jobB = await prisma.job.create({
      data: {
        title: "Product Designer",
        department: "Design",
        location: "Remote",
        workMode: "Remote",
        employmentType: "Full-time",
        status: "open",
        hardCriteria: { minYearsExperience: 4, requiredSkills: ["Figma", "UX"] },
        softCriteria: { preferredDomains: ["SaaS"] },
        niceToHave: { bonusSkills: ["Design systems"] },
        sourceWeights: { referral: 1, direct: 1, jobBoard: 1 },
        targetShortlistSize: 8,
      },
    });
  }

  // Demo candidates - find existing or create new
  const existingAnanya = await prisma.candidate.findFirst({
    where: { email: "ananya@example.com" },
  });
  if (!existingAnanya) {
    await prisma.candidate.create({
      data: {
        name: "Ananya Rao",
        email: "ananya@example.com",
        jobId: jobA.id,
        currentTitle: "SDE II",
        currentCompany: "FinTech Co",
        yearsOfExperience: 4.5,
        location: "Bangalore, India",
        source: "Referral",
        status: "To Review",
        explicitSkills: ["Java", "Spring Boot", "Postgres"],
        inferredSkills: ["Distributed systems", "API design"],
      },
    });
  }

  const existingMichael = await prisma.candidate.findFirst({
    where: { email: "michael@example.com" },
  });
  if (!existingMichael) {
    await prisma.candidate.create({
      data: {
        name: "Michael Tan",
        email: "michael@example.com",
        jobId: jobB.id,
        currentTitle: "Product Designer",
        currentCompany: "SaaS Studio",
        yearsOfExperience: 6,
        location: "Singapore",
        source: "JobBoard",
        status: "New",
        explicitSkills: ["Figma", "UX Research"],
        inferredSkills: ["Design systems"],
      },
    });
  }

  const existingPriya = await prisma.candidate.findFirst({
    where: { email: "priya.backend@example.com" },
  });
  if (!existingPriya) {
    await prisma.candidate.create({
      data: {
        name: "Priya Sharma",
        email: "priya.backend@example.com",
        jobId: jobA.id,
        currentTitle: "Backend Engineer",
        currentCompany: "NovaPay",
        yearsOfExperience: 5,
        location: "Remote, India",
        source: "Direct",
        status: "Shortlisted",
        explicitSkills: ["Go", "Kubernetes", "PostgreSQL"],
        inferredSkills: ["Microservices", "API design"],
      },
    });
  }

  const existingRahul = await prisma.candidate.findFirst({
    where: { email: "rahul.product@example.com" },
  });
  if (!existingRahul) {
    await prisma.candidate.create({
      data: {
        name: "Rahul Jain",
        email: "rahul.product@example.com",
        jobId: jobB.id,
        currentTitle: "Senior Product Designer",
        currentCompany: "Craftly",
        yearsOfExperience: 7,
        location: "Bangalore, India",
        source: "Referral",
        status: "To Review",
        explicitSkills: ["Figma", "Design systems", "Interaction design"],
        inferredSkills: ["User research", "Design ops"],
      },
    });
  }

  const existingSara = await prisma.candidate.findFirst({
    where: { email: "sara@example.com" },
  });
  if (!existingSara) {
    await prisma.candidate.create({
      data: {
        name: "Sara Lee",
        email: "sara@example.com",
        jobId: jobA.id,
        currentTitle: "Platform Engineer",
        currentCompany: "CloudStack",
        yearsOfExperience: 6,
        location: "Singapore",
        source: "JobBoard",
        status: "Needs Clarification",
        explicitSkills: ["AWS", "Terraform", "Node.js"],
        inferredSkills: ["SRE", "Observability"],
      },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
