const path=require("node:path");
const {runTests}=require("@vscode/test-electron");
const root=path.resolve(__dirname,"../..");
runTests({
  extensionDevelopmentPath:__dirname,
  extensionTestsPath:path.join(__dirname,"host-tests.cjs"),
  launchArgs:[root,"--disable-extensions","--disable-workspace-trust","--skip-welcome","--skip-release-notes"]
}).catch(error=>{console.error(error);process.exitCode=1;});
