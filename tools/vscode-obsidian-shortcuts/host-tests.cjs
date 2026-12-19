const vscode=require("vscode");
const fs=require("node:fs/promises");
const path=require("node:path");
const assert=require("node:assert/strict");
async function run(){
  const root=vscode.workspace.workspaceFolders[0].uri.fsPath;
  const filename=path.join(root,"src/content/blog","shortcut-host-test-"+process.pid+".md");
  const outside=path.join(root,"shortcut-host-test-"+process.pid+".md");
  const command=(name)=>vscode.commands.executeCommand("blogObsidian."+name);
  const selection=(a,b=a)=>new vscode.Selection(new vscode.Position(0,a),new vscode.Position(0,b));
  try {
    await fs.writeFile(filename,"내용\n다음","utf8");
    await fs.writeFile(outside,"outside","utf8");
    const doc=await vscode.workspace.openTextDocument(filename);
    const editor=await vscode.window.showTextDocument(doc);
    await vscode.extensions.getExtension("guseoh.blog-obsidian-shortcuts").activate();
    editor.selection=selection(0);
    await command("integrate");
    assert.equal(doc.getText(),"> 내용\n다음");
    await command("integrate");
    assert.equal(doc.getText(),"> > 내용\n다음");
    await vscode.commands.executeCommand("undo");
    assert.equal(doc.getText(),"> 내용\n다음");
    await command("unintegrate");
    assert.equal(doc.getText(),"내용\n다음");
    editor.selection=selection(0,2);
    await command("inline");
    assert.equal(doc.getText(),"`내용`\n다음");
    await command("inline");
    assert.equal(doc.getText(),"내용\n다음");
    await command("lint");
    assert.equal(doc.getText(),"내용\n다음\n");
    assert.equal(doc.isDirty,true);
    await vscode.commands.executeCommand("workbench.action.files.revert");
    await command("preview");
    assert.ok(vscode.window.tabGroups.activeTabGroup.activeTab?.input instanceof vscode.TabInputWebview,"Markdown preview opened");
    await command("source");
    assert.equal(vscode.window.activeTextEditor?.document.uri.fsPath,filename,"Source command returns to the correct post");
    const other=await vscode.workspace.openTextDocument(outside);
    await vscode.window.showTextDocument(other);
    await command("integrate");
    assert.equal(other.getText(),"outside");
    console.log("VS Code extension host command tests passed");
  } finally {
    await vscode.commands.executeCommand("workbench.action.files.revert");
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
    await fs.rm(filename,{force:true});
    await fs.rm(outside,{force:true});
  }
}
module.exports={run};
