import {useEffect,useRef} from 'react';
import {EditorContent,useEditor} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import {Table} from '@tiptap/extension-table';
import {TableRow} from '@tiptap/extension-table-row';
import {TableHeader} from '@tiptap/extension-table-header';
import {TableCell} from '@tiptap/extension-table-cell';
import {Bold,Italic,Underline as UnderlineIcon,Heading2,List,ListOrdered,CheckSquare,Quote,Code,Table2,Undo2,Redo2} from 'lucide-react';

function Tool({label,active,disabled,saveSelection,action,children}:{label:string;active?:boolean;disabled?:boolean;saveSelection:()=>void;action:()=>void;children:React.ReactNode}){
 return <button type="button" className={`tool${active?' active':''}`} title={label} aria-label={label} disabled={disabled} onPointerDown={e=>{e.preventDefault();saveSelection()}} onMouseDown={e=>e.preventDefault()} onClick={action}>{children}</button>
}
export function Editor({value,onChange}:{value:string;onChange:(html:string)=>void}){
 const selected=useRef<{from:number;to:number}|null>(null);
 const editor=useEditor({extensions:[StarterKit.configure({heading:{levels:[1,2,3]}}),Underline,Placeholder.configure({placeholder:'Start with a thought, an idea, or a question…'}),Link.configure({openOnClick:false}),TaskList,TaskItem.configure({nested:true}),Table.configure({resizable:true}),TableRow,TableHeader,TableCell],content:value||'<p></p>',shouldRerenderOnTransaction:true,editorProps:{attributes:{'aria-label':'Notebook page content'}},onUpdate:({editor})=>onChange(editor.getHTML())});
 useEffect(()=>{if(!editor)return;const next=value||'<p></p>';if(editor.getHTML()!==next)editor.commands.setContent(next,false)},[editor,value]);
 if(!editor)return <div className="editor-loading">Preparing page…</div>;
 const keep=()=>{const {from,to}=editor.state.selection;selected.current={from,to}};
 const run=(fn:()=>void)=>()=>{if(selected.current)editor.commands.setTextSelection(selected.current);fn();selected.current=null};
 const tool=(label:string,icon:React.ReactNode,active:boolean,fn:()=>void,disabled=false)=><Tool key={label} label={label} active={active} disabled={disabled} saveSelection={keep} action={run(fn)}>{icon}</Tool>;
 return <div className="editor-wrap"><div className="toolbar-panel"><div className="toolbar-caption">FORMATTING</div><div className="toolbar">{tool('Bold',<Bold size={18}/>,editor.isActive('bold'),()=>editor.chain().focus().toggleBold().run())}{tool('Italic',<Italic size={18}/>,editor.isActive('italic'),()=>editor.chain().focus().toggleItalic().run())}{tool('Underline',<UnderlineIcon size={18}/>,editor.isActive('underline'),()=>editor.chain().focus().toggleUnderline().run())}<span className="divider"/>{tool('Heading',<Heading2 size={18}/>,editor.isActive('heading'),()=>editor.chain().focus().toggleHeading({level:2}).run())}{tool('Bulleted list',<List size={19}/>,editor.isActive('bulletList'),()=>editor.chain().focus().toggleBulletList().run())}{tool('Numbered list',<ListOrdered size={19}/>,editor.isActive('orderedList'),()=>editor.chain().focus().toggleOrderedList().run())}{tool('Checklist',<CheckSquare size={18}/>,editor.isActive('taskList'),()=>editor.chain().focus().toggleTaskList().run())}{tool('Quote',<Quote size={18}/>,editor.isActive('blockquote'),()=>editor.chain().focus().toggleBlockquote().run())}{tool('Code block',<Code size={18}/>,editor.isActive('codeBlock'),()=>editor.chain().focus().toggleCodeBlock().run())}{tool('Insert table',<Table2 size={18}/>,editor.isActive('table'),()=>editor.chain().focus().insertTable({rows:3,cols:3,withHeaderRow:true}).run())}<span className="toolbar-spacer"/>{tool('Undo',<Undo2 size={18}/>,false,()=>editor.chain().focus().undo().run(),!editor.can().undo())}{tool('Redo',<Redo2 size={18}/>,false,()=>editor.chain().focus().redo().run(),!editor.can().redo())}</div></div><EditorContent editor={editor} className="tiptap"/></div>
}
