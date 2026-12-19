const test=require("node:test");
const assert=require("node:assert/strict");
const {quote,wraps,apply}=require("./edits.cjs");
const manifest=require("./package.json");
const sel=(anchor,active=anchor)=>({anchor,active});
function check(source,plan,expected,positions){
  assert.equal(apply(source,plan.edits),expected);
  if(positions)assert.deepEqual(plan.selections,positions);
}
test("Ctrl+X with caret and repeated nesting",()=>{
  check("text",quote("text",[sel(0)]),"> text",[sel(2)]);
  check("> text",quote("> text",[sel(0)]),"> > text",[sel(0)]);
  check("> [!more]- 상세",quote("> [!more]- 상세",[sel(4)]),"> > [!more]- 상세",[sel(6)]);
});
test("Ctrl+X preserves selection direction, blank lines, CRLF, next-line endpoint",()=>{
  const text="a\r\n\r\nb";
  check(text,quote(text,[sel(6,0)]),"> a\r\n> \r\n> b",[sel(12,0)]);
  check("a\nb",quote("a\nb",[sel(0,2)]),"> a\n> b",[sel(0,6)]);
});
test("multiple cursors on one line not double applied; removal strips one level",()=>{
  check("abc",quote("abc",[sel(1),sel(2)]),"> abc",[sel(3),sel(4)]);
  check("> > a\n> [!more]- b",quote("> > a\n> [!more]- b",[sel(0,17)],true),"> a\n[!more]- b");
});
test("inline code wraps selected text, toggles selected delimiters and empty caret",()=>{
  check("abc",wraps("abc",[sel(0,3)],"inline"),"`abc`",[sel(1,4)]);
  check("`abc`",wraps("`abc`",[sel(1,4)],"inline"),"abc",[sel(0,3)]);
  check("abc",wraps("abc",[sel(1)],"inline"),"a``bc",[sel(2)]);
  check("a`b",wraps("a`b",[sel(0,3)],"inline"),"``a`b``");
});
test("fence preserves full selected lines, handles nested fences, and CRLF",()=>{
  check("abc\r\nnext",wraps("abc\r\nnext",[sel(0,5)],"codeblock","\r\n"),"```\r\nabc\r\n```\r\nnext");
  check("```",wraps("```",[sel(0,3)],"codeblock"),"````\n```\n````");
});
test("details template and More callout",()=>{
  check("",wraps("",[sel(0)],"details"),"<details>\n<summary></summary>\n\n\n\n</details>\n\n");
  check("a\nb",wraps("a\nb",[sel(0,3)],"more"),"> [!more]- 상세 설명\n> a\n> b");
});
test("overlap is rejected without destructive edits",()=>{
  assert.throws(()=>wraps("abc",[sel(0,2),sel(1,3)],"inline"),/Overlapping/);
});
test("ten source hotkeys are scoped; no default global opt-in",()=>{
  const keys=manifest.contributes.keybindings;
  assert.deepEqual([...new Set(keys.map(k=>k.key))].sort(),["ctrl+alt+d","ctrl+alt+e","ctrl+alt+l","ctrl+alt+q","ctrl+down","ctrl+e","ctrl+q","ctrl+shift+a","ctrl+up","ctrl+x"]);
  assert.ok(keys.every(k=>k.when.includes("config.blogObsidian.shortcuts.enabled") && /blogObsidian\.(editor|preview)Active/.test(k.when)));
  assert.equal(manifest.contributes.configuration.properties["blogObsidian.shortcuts.enabled"].default,false);
  assert.equal(manifest.capabilities.untrustedWorkspaces.supported,false);
});
