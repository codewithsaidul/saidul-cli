#!/usr/bin/env node

import fs from "fs";
import path from "path";
import inquirer from "inquirer";

const args = process.argv.slice(2);

if (args.length < 2) {
  console.log("Usage: cws create <feature_name>");
  process.exit(1);
}

const [cmd, featureName] = args;

if (cmd !== "create") {
  console.log("Invalid command. Use: cws create <feature_name>");
  process.exit(1);
}

async function main() {
  // Step 1: Select DB type via arrow keys
  const dbAnswer = await inquirer.prompt([
    {
      type: "list",
      name: "dbType",
      message: "Choose your database system:",
      choices: ["prisma", "mongoose", "raw-mongodb"],
      default: "prisma",
    },
  ]);

  const dbType = dbAnswer.dbType;

  // Step 2: Ask if user wants to generate inside src/app or just src
  const pathAnswer = await inquirer.prompt([
    {
      type: "confirm",
      name: "useAppFolder",
      message: "Do you want to generate the module inside src/app?",
      default: true,
    },
  ]);

  const baseDir = path.join(
    process.cwd(),
    "src",
    pathAnswer.useAppFolder ? "app/modules" : "modules",
    featureName
  );

  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }

  const files = [
    `${featureName}.service.ts`,
    `${featureName}.controller.ts`,
    `${featureName}.route.ts`,
  ];
  if (dbType === "mongoose") files.push(`${featureName}.model.ts`);

  const pascalName = featureName.replace(/(^\w|_\w)/g, (m) =>
    m.replace("_", "").toUpperCase()
  );

  const templates = {
    service: `// ${featureName}.service.ts
export const ${pascalName}Service = {
  async create(payload: any) { return payload; },
  async findAll() { return []; },
};
`,
    controller: `// ${featureName}.controller.ts
import { Request, Response } from "express";
import { ${pascalName}Service } from "./${featureName}.service";

export const ${pascalName}Controller = {
  async create(req: Request, res: Response) {
    const data = await ${pascalName}Service.create(req.body);
    res.json(data);
  },
  async index(req: Request, res: Response) {
    const list = await ${pascalName}Service.findAll();
    res.json(list);
  },
};
`,
    route: `// ${featureName}.route.ts
import { Router } from "express";
import { ${pascalName}Controller } from "./${featureName}.controller";

const router = Router();
router.post("/", ${pascalName}Controller.create);
router.get("/", ${pascalName}Controller.index);

export default router;
`,
    model: `// ${featureName}.model.ts (for Mongoose)
import mongoose from "mongoose";

const ${featureName}Schema = new mongoose.Schema({
  // define schema fields
});

export const ${pascalName}Model = mongoose.model("${pascalName}", ${featureName}Schema);
`,
  };

  for (const f of files) {
    const target = path.join(baseDir, f);
    let content = "";
    if (f.endsWith(".service.ts")) content = templates.service;
    else if (f.endsWith(".controller.ts")) content = templates.controller;
    else if (f.endsWith(".route.ts")) content = templates.route;
    else if (f.endsWith(".model.ts")) content = templates.model;

    fs.writeFileSync(target, content, "utf-8");
  }

  const generatedPath = pathAnswer.useAppFolder
    ? `src/app/modules/${featureName}`
    : `src/modules/${featureName}`;

  console.log(`
---------------------------------------------
👏  Hey there! Your "${featureName}" module is ready.
---------------------------------------------
Generated files in: ${generatedPath}

• Service       : ${featureName}.service.ts
• Controller    : ${featureName}.controller.ts
• Route         : ${featureName}.route.ts
${dbType === "mongoose" ? `• Model         : ${featureName}.model.ts` : ""}

Database system: ${dbType.charAt(0).toUpperCase() + dbType.slice(1)}
You can now start implementing your business logic! 🚀

Happy coding! ✨
---------------------------------------------
`);
}

main();
