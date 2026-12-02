
type Status="stop"|"todo"|"done";

abstract class UIComponent<T extends HTMLElement>{
    templateEl:HTMLTemplateElement;
    element:T;

    constructor(templateId:string){
        //template要素の取得とクローン
        //ターゲットのtemplate要素を取得
        this.templateEl=document.querySelector(templateId)!;

        //template要素のコンテンツを複製、trueを渡すことですべての階層でクローンする
        const clone=this.templateEl.content.cloneNode(true) as DocumentFragment;
        this.element=clone.firstElementChild as T;

    }
    
}






class Task  extends UIComponent<HTMLDivElement>{
  title:string;
  x:number;
  y:number;
  status:Status;
  checkBtn:HTMLButtonElement;
  deleteBtn:HTMLButtonElement;
  private onDelete: (task: Task) => void;

  constructor(title:string, onDelete:(task:Task)=>void){
    super("#task-item-template");
    this.title=title;
    this.status="todo";
    this.x=0;
    this.y=0;
    this.checkBtn=this.element.querySelector(".check-btn")!;
    this.deleteBtn=this.element.querySelector(".delete-btn")!;
    this.onDelete=onDelete;
    this.setup();
    this.event();

    this.setupPointerDrag();
  }

  setup(){
    //リストの名前とかを設定
    this.element.querySelector(".task-title")!.textContent=this.title;
    this.element.querySelector(".task-title")!.id=this.title;
  }

  private event(){
    this.checkBtn.addEventListener("click",this.check.bind(this));
    this.deleteBtn.addEventListener("click",this.delete.bind(this));
  }

  public updatePosition(containerRect:DOMRect,rect:DOMRect){
    if(this.x>=0 && this.x<=containerRect.width-rect.width && this.y>=0 && this.y<=containerRect.height-rect.height){
      this.element.style.left=`${this.x}px`;
      this.element.style.top = `${this.y}px`;
    }
  }



  private setupPointerDrag() {
    let offsetX = 0;
    let offsetY = 0;

    this.element.addEventListener("pointerdown", (e: PointerEvent) => {
      const rect = this.element.getBoundingClientRect();

      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;

      const onMove = (e: PointerEvent,) => {
            const container= this.element.parentElement!;
            const containerRect = container.getBoundingClientRect();

            this.x = e.clientX - containerRect.left - offsetX;
            this.y = e.clientY - containerRect.top - offsetY;

            console.log("moving!!");
            this.updatePosition(containerRect,rect);
      };

      const onUp = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        console.log("stop move!!");
      };

      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      console.log("登録したよ");
    });
  }


  private check(){
    this.status="done";
    const tasks = document.querySelectorAll<HTMLElement>(".task-flex");
console.log(tasks.length);
    this.moveStatus();
  }
  private delete(){
    this.onDelete(this);
  }

  private moveStatus(){
    if(this.status=="stop"){
      console.log("stopだよ");
      this.element.classList.remove("li-done");
      this.element.classList.remove("li-todo");
      this.element.classList.add("li-stop");
    }else if(this.status=="todo"){
      console.log("todoだよ");
      this.element.classList.remove("li-done");
      this.element.classList.add("li-todo");
      this.element.classList.remove("li-stop");
    }else if(this.status=="done"){
      console.log("doneだよ");
      this.element.classList.add("li-done");
      this.element.classList.remove("li-todo");
      this.element.classList.remove("li-stop");
    }
  }

  
}

class List extends UIComponent<HTMLDivElement>{
  title:string;
  descrip:string;
  form:HTMLFormElement;
  formTitle:HTMLInputElement;
  tasks:Task[];

  constructor(title:string,descrip:string){
    super("#task-list-template");
    this.title=title;
    this.descrip=descrip;
    this.form=this.element.querySelector(".task-form")!;
    this.formTitle=this.element.querySelector(".task-form-title")!;
    this.tasks=[];
    this.setup();
    this.event();
  }
  setup(){
    //リストの名前とかを設定
    this.element.querySelector(".list-title")!.textContent=this.title;
    this.element.querySelector(".list-title")!.id=this.title;
    this.element.querySelector(".list-description")!.textContent=this.descrip;
  }

  
  private event(){
     this.form.addEventListener("submit",this.addTask.bind(this));
  }



  addTask(event:Event):void{
   event.preventDefault();//ブラウザのデフォルトの動き（リロード、別のURLに飛ぶ）停止
   console.log("dfgiasoui");
   //確認用の処理
   const task=new Task(
    this.formTitle.value,
    this.removeTask.bind(this)
  );

   //Listの配列に入れる
   this.tasks.push(task);
   console.log(this.formTitle.value);
   console.log(this.formTitle.value);
   const ul=this.element.querySelector(".list-container")!;
   ul.appendChild(task.element);

   //フォームの内容を消すよ
   this.clearInputs();
  }
  private clearInputs():void{
       this.formTitle.value="";
  }


  removeTask(task:Task):void{
    console.log("taskを削除しますよ");
    this.tasks=this.tasks.filter(t=>t!==task);//データ削除
    task.element.remove();                    //見た目削除
  }



}

class Project{
  lists:List[];

  constructor(){
    this.lists=[];
  }

  addList(list:List){
    this.lists.push(list);
  }

  removeList(list:List){
    this.lists=this.lists.filter(item=>item!==list);
  }
}

class TaskForm{
  project: Project;
  form:HTMLFormElement;
  formTitle:HTMLInputElement;
  formDescription:HTMLInputElement;

  constructor(project: Project){
    this.project=project;
    this.form=document.querySelector("#list-form")!;
    this.formTitle=document.querySelector("#form-title")!;
    this.formDescription=document.querySelector("#form-description")!;
  
    this.event();
  }
  private event(){
     this.form.addEventListener("submit",this.submit.bind(this));
  }

  private submit(event:Event){
    console.log("送信ボタンが押されたよ");
    event.preventDefault();//ブラウザのデフォルトの動き（リロード、別のURLに飛ぶ）停止

    //確認用の処理
    console.log(this.formTitle.value);
    console.log(this.formDescription.value);


    const list=new List(this.formTitle.value,this.formDescription.value);
    this.project.addList(list);
    const container=document.querySelector("#container");
    container?.insertAdjacentElement("beforeend",list.element);

    //フォームをクリア
    this.clearInputs();
  }

 

  private clearInputs():void{
       this.formTitle.value="";
       this.formDescription.value="";
  }
}

//星の形を作る
const MakeStar=():void=>{
  const svg = document.getElementById("svg")!;
  const cx = 250;
  const cy = 250;
  const outerR = 8;
  const innerR = 3;
  const points = 8;
  let path = "";

  for (let i = 0; i <= points; i++) {
    const angle = (i * Math.PI * 2) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;

    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;

    path += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  }
  
  const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
  el.setAttribute("d", path);
  el.setAttribute("stroke", "#ffffdb");
  el.setAttribute("stroke-width", "2");
  el.setAttribute("fill", "#ffffdb");
  svg.appendChild(el);
  console.log(svg);

}

MakeStar();
const project = new Project();
new TaskForm(project);