"use strict";
const vscode=require("vscode");
const path=require("node:path");
const fs=require("node:fs");
const {pathToFileURL}=require("node:url");
const {quote,wraps}=require("./edits.cjs");

const namespace="blogObsidian";
function rootFor(uri) {
  if(!uri || uri.scheme!=="file" || !vscode.workspace.isTrusted) return;
  const folder=vscode.workspace.getWorkspaceFolder(uri);
  if(!folder) return;
  const config=vscode.workspace.getConfiguration(namespace,uri).inspect("shortcuts.enabled");
  if((config?.workspaceFolderValue ?? config?.workspaceValue)!==true) return;
  try {
    if(JSON.parse(fs.readFileSync(path.join(folder.uri.fsPath,"package.json"),"utf8")).name!=="guseo-github-pages-blog") return;
  } catch { return; }
  const relative=path.relative(folder.uri.fsPath,uri.fsPath).split(path.sep).join("/");
  if(!/^src\/content\/blog\/(?:.*\/)?[^/]+\.md$/i.test(relative)) return;
  return folder.uri.fsPath;
}
async function edit(kind) {
  const editor=vscode.window.activeTextEditor;
  if(!editor || editor.document.languageId!=="markdown" || !rootFor(editor.document.uri)) return;
  const doc=editor.document, source=doc.getText();
  const selections=editor.selections.map(s=>({anchor:doc.offsetAt(s.anchor),active:doc.offsetAt(s.active)}));
  const plan=kind==="integrate"||kind==="unintegrate"
    ? quote(source,selections,kind==="unintegrate")
    : wraps(source,selections,kind,doc.eol===vscode.EndOfLine.CRLF?"\r\n":"\n");
  if(!plan.edits.length)return;
  const success=await editor.edit(builder=>{
    for(const e of plan.edits) builder.replace(new vscode.Range(doc.positionAt(e.start),doc.positionAt(e.end)),e.text);
  },{undoStopBefore:true,undoStopAfter:true});
  if(success)editor.selections=plan.selections.map(s=>new vscode.Selection(doc.positionAt(s.anchor),doc.positionAt(s.active)));
}
async function lint(){
  const editor=vscode.window.activeTextEditor;
  if(!editor || editor.document.languageId!=="markdown")return;
  const doc=editor.document, root=rootFor(doc.uri);
  if(!root)return;
  const version=doc.version, original=doc.getText(), selections=editor.selections;
  const {formatPost}=await import(pathToFileURL(path.join(root,"scripts","format-posts.mjs")).href);
  const result=formatPost(original);
  const formatted=doc.eol===vscode.EndOfLine.CRLF?result.replace(/\n/g,"\r\n"):result;
  if(doc.version!==version || formatted===original)return;
  const success=await editor.edit(b=>b.replace(new vscode.Range(doc.positionAt(0),doc.positionAt(original.length)),formatted),{undoStopBefore:true,undoStopAfter:true});
  if(success)editor.selections=selections.map(s=>new vscode.Selection(doc.validatePosition(s.anchor),doc.validatePosition(s.active)));
}
function activate(context){
  let source, previewTab;
  function previewActive(){
    const tab=vscode.window.tabGroups.activeTabGroup.activeTab;
    return !!(source && rootFor(source) && tab===previewTab && tab?.input instanceof vscode.TabInputWebview && /markdown\.preview/i.test(tab.input.viewType));
  }
  function refresh(){
    const editor=vscode.window.activeTextEditor;
    return Promise.all([
      vscode.commands.executeCommand("setContext","blogObsidian.editorActive",!!(editor && editor.document.languageId==="markdown" && rootFor(editor.document.uri))),
      vscode.commands.executeCommand("setContext","blogObsidian.previewActive",previewActive())
    ]);
  }
  async function preview(forceSource=false){
    if(previewActive()){
      await vscode.window.showTextDocument(source,{viewColumn:vscode.window.tabGroups.activeTabGroup.viewColumn});
      return;
    }
    const editor=vscode.window.activeTextEditor;
    if(!editor || !rootFor(editor.document.uri))return;
    if(forceSource) return; // Source is already the editable VS Code representation.
    source=editor.document.uri;
    previewTab=undefined;
    // Lock the preview to this post so it cannot silently follow another
    // editor while our preview-specific shortcut context is active.
    await vscode.commands.executeCommand("markdown.showPreview",source,undefined,{locked:true});
    for(let i=0;i<20;i++){
      const tab=vscode.window.tabGroups.activeTabGroup.activeTab;
      if(tab?.input instanceof vscode.TabInputWebview && /markdown\.preview/i.test(tab.input.viewType)){
        previewTab=tab;
        break;
      }
      await new Promise(resolve=>setTimeout(resolve,25));
    }
    await refresh();
  }
  const scoped=(fn)=>()=>{if (rootFor(vscode.window.activeTextEditor?.document.uri)) return fn();};
  const cmds={integrate:()=>edit("integrate"),unintegrate:()=>edit("unintegrate"),inline:()=>edit("inline"),
    codeblock:()=>edit("codeblock"),details:()=>edit("details"),more:()=>edit("more"),lint,
    preview:()=>preview(),source:()=>preview(true),
    scrollUp:scoped(()=>vscode.commands.executeCommand("editorScroll",{to:"up",by:"line",value:1,revealCursor:false})),
    scrollDown:scoped(()=>vscode.commands.executeCommand("editorScroll",{to:"down",by:"line",value:1,revealCursor:false})),
    sidebar:scoped(()=>vscode.commands.executeCommand("workbench.action.toggleSidebarVisibility"))};
  for(const [name,fn] of Object.entries(cmds))context.subscriptions.push(vscode.commands.registerCommand(namespace+"."+name,async()=>{
    try{await fn();}catch(error){vscode.window.showErrorMessage("Blog Obsidian Shortcuts: "+error.message);}
  }));
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabs(refresh),vscode.window.tabGroups.onDidChangeTabGroups(refresh),vscode.window.onDidChangeActiveTextEditor(refresh),vscode.workspace.onDidChangeConfiguration(refresh));
  refresh();
}
module.exports={activate};
