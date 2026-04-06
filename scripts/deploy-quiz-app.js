const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const expoAppDir = 'D:\\test generator';
const portfolioDir = 'D:\\xampp\\htdocs\\my-port\\my-portfolio';
const targetDir = path.join(portfolioDir, 'quiz-app');
const indexHtmlPath = path.join(portfolioDir, 'index.html');
const quizLinkHtml = '<a href="quiz-app/index.html" target="_blank">Open My Quiz App</a>';

function logStep(message) {
  console.log(message);
}

function removeDirectoryContents(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return;
  }

  for (const entry of fs.readdirSync(dirPath)) {
    const entryPath = path.join(dirPath, entry);
    fs.rmSync(entryPath, { recursive: true, force: true });
  }
}

function copyDirectory(sourceDir, destinationDir) {
  fs.mkdirSync(destinationDir, { recursive: true });

  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    const sourcePath = path.join(sourceDir, entry.name);
    const destinationPath = path.join(destinationDir, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath);
      continue;
    }

    fs.copyFileSync(sourcePath, destinationPath);
  }
}

function findWebBuildOutput(appDir) {
  const candidates = ['dist', 'web-build', 'build'].map((folderName) =>
    path.join(appDir, folderName)
  );

  const match = candidates.find((candidate) => fs.existsSync(candidate));

  if (!match) {
    throw new Error(
      `Could not find a web build output folder. Checked: ${candidates.join(', ')}`
    );
  }

  return match;
}

function updatePortfolioLink() {
  const currentHtml = fs.readFileSync(indexHtmlPath, 'utf8');

  if (currentHtml.includes(quizLinkHtml)) {
    return false;
  }

  const primaryInsertTarget =
    '<a href="https://github.com/AquinoKevs" target="_blank" class="secondary-btn">View GitHub Profile</a>';

  let updatedHtml;

  if (currentHtml.includes(primaryInsertTarget)) {
    updatedHtml = currentHtml.replace(
      primaryInsertTarget,
      `${primaryInsertTarget}\n                            ${quizLinkHtml}`
    );
  } else {
    const fallbackInsertTarget = '</main>';

    if (!currentHtml.includes(fallbackInsertTarget)) {
      throw new Error('Could not find a safe place to insert the quiz app link in index.html.');
    }

    updatedHtml = currentHtml.replace(
      fallbackInsertTarget,
      `    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">\n        ${quizLinkHtml}\n    </div>\n</main>`
    );
  }

  fs.writeFileSync(indexHtmlPath, updatedHtml, 'utf8');
  return true;
}

function rewriteExportedIndexPaths() {
  const exportedIndexPath = path.join(targetDir, 'index.html');

  if (!fs.existsSync(exportedIndexPath)) {
    throw new Error(`Exported index file not found at ${exportedIndexPath}`);
  }

  const currentHtml = fs.readFileSync(exportedIndexPath, 'utf8');
  const updatedHtml = currentHtml
    .replace(/href="\/(?!\/)/g, 'href="./')
    .replace(/src="\/(?!\/)/g, 'src="./');

  fs.writeFileSync(exportedIndexPath, updatedHtml, 'utf8');
}

function buildExpoWebApp() {
  execSync('cmd /c npx expo export --platform web', {
    cwd: expoAppDir,
    stdio: 'inherit',
  });
}

function main() {
  logStep('Building quiz app for web...');
  buildExpoWebApp();

  const buildOutputDir = findWebBuildOutput(expoAppDir);

  logStep('Copying web build to portfolio...');
  fs.mkdirSync(targetDir, { recursive: true });
  removeDirectoryContents(targetDir);
  copyDirectory(buildOutputDir, targetDir);
  rewriteExportedIndexPaths();

  logStep('Updating portfolio link...');
  updatePortfolioLink();

  logStep('Finished.');
}

try {
  main();
} catch (error) {
  console.error(`Deployment failed: ${error.message}`);
  process.exit(1);
}
