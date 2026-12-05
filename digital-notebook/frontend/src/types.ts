export interface Notebook { id:number; title:string; description:string; cover_color:string; icon:string; created_at:string; updated_at:string; page_count:number }
export interface Page { id:number; notebook_id:number; title:string; content:string; page_date:string; position:number; created_at:string; updated_at:string; is_pinned:boolean }
