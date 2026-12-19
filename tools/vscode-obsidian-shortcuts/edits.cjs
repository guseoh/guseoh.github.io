"use strict";

// All positions use VS Code's UTF-16 offsets. Preserve CRLF and selection direction.
function lines(text) {
  const starts = [0];
  for (const m of text.matchAll(/\r\n|\n|\r/g)) starts.push(m.index + m[0].length);
  return starts;
}
function lineAt(starts, offset) {
  let i = 0;
  while (i + 1 < starts.length && starts[i + 1] <= offset) i++;
  return i;
}
function bounds(s) { return [Math.min(s.anchor, s.active), Math.max(s.anchor, s.active)]; }
function apply(text, edits) {
  return [...edits].sort((a,b) => b.start-a.start).reduce((t,e) => t.slice(0,e.start)+e.text+t.slice(e.end), text);
}
function quote(text, selections, remove = false) {
  const starts = lines(text), selected = new Set();
  for (const s of selections) {
    const [a,b] = bounds(s);
    for (let i=lineAt(starts,a); i<=lineAt(starts,b); i++) selected.add(i);
  }
  const edits = [...selected].sort((a,b)=>a-b).flatMap(i => {
    const start = starts[i];
    const prefix = text.slice(start).match(/^> ?/)?.[0];
    return remove ? (prefix ? [{start,end:start+prefix.length,text:""}] : []) : [{start,end:start,text:"> "}];
  });
  function map(offset, stayAtStart) {
    let delta=0;
    for (const e of edits) {
      if (offset < e.start || (offset === e.start && stayAtStart)) break;
      if (offset < e.end) return e.start+delta;
      delta += e.text.length-(e.end-e.start);
    }
    return offset+delta;
  }
  return {edits, selections: selections.map(s => {
    const [a,b] = bounds(s);
    const start=starts[lineAt(starts,a)];
    // Callout Integrator leaves a selection beginning at column zero at zero;
    // an empty cursor moves past the first quote, except on an existing quote.
    const stay=a===start && (a!==b || (!remove && text[start]===">"));
    const x=map(a,stay), y=map(b,a===b && stay);
    return s.anchor<=s.active ? {anchor:x,active:y} : {anchor:y,active:x};
  })};
}
function fenceFor(text, min=1) {
  return "`".repeat(Math.max(min, ...[...text.matchAll(/`+/g)].map(m=>m[0].length+1)));
}
function wraps(text, selections, kind, eol="\n") {
  const starts=lines(text);
  const plans=selections.map(s=>{
    let [start,end]=bounds(s);
    if (kind==="inline" && start===end) {
      // Obsidian-style empty insertion, or toggle the enclosing inline code.
      const lineStart=starts[lineAt(starts,start)];
      const line=text.slice(lineStart).split(/\r?\n/)[0];
      const col=start-lineStart;
      const span=[...line.matchAll(/(?<!`)(`+)(?!`)([^\n]*?)\1(?!`)/g)].find(m=>m.index<=col && col<=m.index+m[0].length);
      if(span){start=lineStart+span.index; end=start+span[0].length;}
    }
    if (kind!=="inline" && start!==end) {
      // Block commands operate on full lines; a selection ending at the next
      // line's column zero must not consume that unrelated line.
      start=starts[lineAt(starts,start)];
      const j=lineAt(starts,end);
      if(end===starts[j] && end>start) end-=text.slice(0,end).endsWith("\r\n")?2:1;
      else { const next=starts[lineAt(starts,end)+1]; end=next===undefined?text.length:next-(text.slice(0,next).endsWith("\r\n")?2:1); }
    }
    const body=text.slice(start,end);
    let replacement, left, right;
    if(kind==="inline"){
      const marked=body.match(/^(`+)([\s\S]*?)\1$/);
      if(marked && !marked[2].includes(marked[1])) {
        replacement=marked[2].replace(/^ (.*) $/s,"$1"); left=0; right=replacement.length;
      } else if (body && text[start-1]==="`" && text[end]==="`" && !body.includes("`")) {
        start--;end++;replacement=body;left=0;right=body.length;
      } else {
        if(/[\r\n]/.test(body)) throw Error("Inline code requires a single-line selection.");
        const fence=fenceFor(body);
        const pad=/^`|`$|^ | $/.test(body)?" ":"";
        replacement=fence+pad+body+pad+fence;left=fence.length+pad.length;right=left+body.length;
      }
    } else if(kind==="codeblock") {
      const fence=fenceFor(body,3);
      replacement=fence+eol+body+eol+fence;left=fence.length+eol.length;right=left+body.length;
    } else if(kind==="details") {
      const before="<details>"+eol+"<summary></summary>"+eol+eol;
      replacement=before+body+eol+eol+"</details>"+eol+eol;
      left=body?before.length:("<details>"+eol+"<summary>").length;
      right=body?left+body.length:left;
    } else if(kind==="more") {
      const header="> [!more]- 상세 설명"+eol;
      replacement=header+body.split(/\r\n|\n|\r/).map(line=>"> "+line).join(eol);
      left=header.length+2;right=body?replacement.length:left;
    } else throw Error("Unknown editing command");
    return {start,end,text:replacement,left,right,reversed:s.anchor>s.active};
  });
  const sorted=[...plans].sort((a,b)=>a.start-b.start||a.end-b.end);
  let delta=0, previous;
  for(const p of sorted) {
    if(previous && (p.start<previous.end || p.start===previous.start)) throw Error("Overlapping selections; select each block once.");
    const a=p.start+delta+p.left,b=p.start+delta+p.right;
    p.selection=p.reversed?{anchor:b,active:a}:{anchor:a,active:b};
    delta+=p.text.length-(p.end-p.start); previous=p;
  }
  return {edits:plans.map(({start,end,text})=>({start,end,text})),selections:plans.map(p=>p.selection)};
}
module.exports={quote,wraps,apply};
