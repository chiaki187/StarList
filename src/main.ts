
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
  editBtn: HTMLButtonElement;
  deleteBtn:HTMLButtonElement;
  taskMenu: HTMLDivElement;
  private stopBtn: HTMLButtonElement;
  private onDelete: (task: Task) => void;
  private isConnectMode: () => boolean;
  private onTaskClick: (task: Task) => void;
  private onPositionChange: () => void;

  constructor(
    title: string,
    onDelete: (task: Task) => void,
    isConnectMode: () => boolean,
    onTaskClick: (task: Task) => void,
    onPositionChange: () => void
  ) {
    super("#task-item-template");
    this.title=title;
    this.status="todo";
    this.x=0;
    this.y=0;
    this.stopBtn = this.element.querySelector(".stop-btn")!;
    this.checkBtn=this.element.querySelector(".check-btn")!;
    this.editBtn = this.element.querySelector(".edit-btn")!;
    this.deleteBtn=this.element.querySelector(".delete-btn")!;
    this.taskMenu=this.element.querySelector(".task-menu")!;
    this.onDelete=onDelete;
    this.setup();
    this.event();
    this.isConnectMode = isConnectMode;
    this.onTaskClick = onTaskClick;
    this.setupPointerDrag();
    this.onPositionChange = onPositionChange;
    

    // 画面のどこかをクリックしたとき
    document.addEventListener("pointerdown", (e: PointerEvent) => {
      const target = e.target as HTMLElement;

      // タスクの上をクリックした場合は何もしない
      if (target.closest(".task-flex")) return;

      // タスク以外ならすべてのメニューを閉じる
      document.querySelectorAll(".task-menu").forEach(menu => {
        menu.classList.add("hidden");
      });
    });
  }

  setup(){
      //リストの名前とかを設定
      this.element.querySelector(".task-title")!.textContent=this.title;
      this.element.querySelector(".task-title")!.id=this.title;
    }

    public updateTitle(newTitle: string): void {
    this.title = newTitle;

    const titleElement = this.element.querySelector(
      ".task-title"
    ) as HTMLDivElement;

    titleElement.textContent = newTitle;
    titleElement.id = newTitle;
  }

  private event() {
    this.checkBtn.addEventListener("click", this.check.bind(this));
    this.deleteBtn.addEventListener("click", this.delete.bind(this));

    // 一時停止・再開
    this.stopBtn.addEventListener("click", (e) => {
      e.stopPropagation();

      if (this.status === "stop") {
        this.status = "todo";
      } else if (this.status === "todo") {
        this.status = "stop";
      }

      this.moveStatus();
    });


    // 編集ボタン
    this.editBtn.addEventListener("click", (e) => {
      e.stopPropagation();

      // TaskFormに編集対象のタスクを知らせる
      document.dispatchEvent(
        new CustomEvent("task-edit", {
          detail: this
        })
      );

      // メニューを閉じる
      this.taskMenu.classList.add("hidden");
    });
  }

  
public updatePosition(containerRect: DOMRect, rect: DOMRect) {
  if (
    this.x >= 0 &&
    this.x <= containerRect.width - rect.width &&
    this.y >= 0
  ) {
    this.element.style.left = `${this.x}px`;
    this.element.style.top = `${this.y}px`;

    // 星の位置が変わったことをListに知らせる
    this.onPositionChange();
  }
}




  private setupPointerDrag() {
    let offsetX = 0;
    let offsetY = 0;

    this.element.addEventListener("pointerdown", (e: PointerEvent) => {
      

      // 左クリック以外は無視
      if (e.button !== 0) return;

      // 操作メニュー内を押した場合は無視
      const target = e.target as HTMLElement;
      if (target.closest(".task-menu")) return;

      const rect = this.element.getBoundingClientRect();

      // 最初に押した位置を記録
      const startX = e.clientX;
      const startY = e.clientY;

      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;

      let isDragging = false;

      const onMove = (e: PointerEvent,) => {
             if (this.isConnectMode()) return;
            // 移動距離を計算
            const distance = Math.hypot(
              e.clientX - startX,
              e.clientY - startY
            );

            // 5px以上動いたらドラッグと判定
            if (!isDragging && distance > 5) {
              isDragging = true;
              this.element.style.cursor = "grabbing";
            }

            // ドラッグ中だけ位置を更新
            if (isDragging) {
              const container= this.element.parentElement!;
              const containerRect = container.getBoundingClientRect();

              this.x = e.clientX - containerRect.left - offsetX;
              this.y = e.clientY - containerRect.top - offsetY;

              console.log("moving!!");
              this.updatePosition(containerRect,rect);
            }    
      };

      const onUp = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        console.log("stop move!!");

        // ドラッグしていなければクリックと判定
        if (!isDragging) {
          console.log("Taskが認識しているモード:", this.isConnectMode());
          // 接続モードの場合
          if (this.isConnectMode()) {
            // タスクメニューをすべて閉じる
            document.querySelectorAll(".task-menu").forEach(menu => {
              menu.classList.add("hidden");
            });

            // Listにクリックを通知
            this.onTaskClick(this);
            return;
          }

          // 通常モードの場合
          const isOpen = !this.taskMenu.classList.contains("hidden");

          // いったんメニューを閉じる
          document.querySelectorAll(".task-menu").forEach(menu => {
            menu.classList.add("hidden");
          });

          // 閉じていた場合だけ開く
          if (!isOpen) {
            this.taskMenu.classList.remove("hidden");
          }
        }
      };

      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      console.log("登録したよ");
    });
  }


  private check(){
    if(this.status==="todo"){
      this.status="done";
    }else{
      this.status="todo";
    }

    this.checkBtn.textContent =
    this.status === "done" ? "↶" : "✓";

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
  private selectedTask: Task | null = null;
  private isConnectMode: boolean = false;
  private svg: SVGSVGElement | null = null;
  private selectedConnection: { from: Task; to: Task } | null = null;
  private connections: { from: Task; to: Task }[] = [];
  title:string;
  descrip:string;
  tasks:Task[];
  isCompleted: boolean;

  constructor(title:string,descrip:string){
    super("#task-list-template");
    this.title=title;
    this.descrip=descrip;
    this.tasks=[];
    this.isCompleted = false;
    this.setup();
  }
  setup(){
    //リストの名前とかを設定
    this.element.querySelector(".list-title")!.textContent=this.title;
    this.element.querySelector(".list-title")!.id=this.title;
    this.element.querySelector(".list-description")!.textContent=this.descrip;
    const connectBtn = this.element.querySelector(".connect-mode-btn")!;

    // タスクを配置する領域を取得
    const container = this.element.querySelector(".list-container")!;


    // 接続線を描画するSVG
    this.svg = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg"
    );

    this.svg.style.position = "absolute";
    this.svg.style.width = "100%";
    this.svg.style.height = "100%";
    this.svg.style.top = "0";
    this.svg.style.left = "0";
    this.svg.style.overflow = "visible";
    this.svg.style.pointerEvents = "none";
    this.svg.style.zIndex = "2";
    

    container.appendChild(this.svg);


    connectBtn.addEventListener("click", () => {
      this.isConnectMode = !this.isConnectMode;
      console.log("接続モード:", this.isConnectMode);
      this.element.classList.toggle("connect-mode", this.isConnectMode);

      connectBtn.textContent = this.isConnectMode
        ? "✧ 戻る"
        : "✧ 星をつなぐ";
    });

    // 星以外の場所をクリックしたら選択を解除
    this.element.addEventListener("click", (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      // 星をクリックした場合
      if (target.closest(".task-flex")) {
        if (this.selectedConnection !== null) {
          this.selectedConnection = null;
          this.drawConnections();
        }
        return;
      }

      // タスクや接続モードボタンのクリックでは解除しない
      if (
        target.closest(".task-flex") ||
        target.closest(".connect-mode-btn")
      ) {
        return;
      }

      this.clearSelectedTask();
    });

    // SVG内の空白や別の線をクリックしたときに選択解除
    this.svg.addEventListener("click", () => {
      if (this.selectedConnection === null) return;

      this.selectedConnection = null;
      this.drawConnections();
    });


    // プロジェクト完了ボタン
    const completeBtn = this.element.querySelector(
      ".project-complete-btn"
    ) as HTMLButtonElement;

    completeBtn.addEventListener("click", () => {

      // タスクが一つもない場合
      if (this.tasks.length === 0) {
        alert("まずはタスクを追加しましょう！");
        return;
      }

      // 未完了タスクの数を調べる
      const unfinishedCount = this.tasks.filter(
        task => task.status !== "done"
      ).length;

      // すでに完了している場合
      if (this.isCompleted) {
        const confirmed = confirm(
          "プロジェクトの完了状態を解除しますか？"
        );

        if (!confirmed) return;

        this.isCompleted = false;
        this.element.classList.remove("project-completing");
        this.element.classList.remove("project-completed");
        // 背景の星空を削除
        this.element.querySelector(".star-field")?.remove();
        // 完了演出用のクラスを解除
        this.element.classList.remove("project-completing");
        this.updateCompleteButton();
        return;
      }

      // 未完了タスクが残っている場合
      if (unfinishedCount > 0) {
        const confirmed = confirm(
          `まだ完了していないタスクが${unfinishedCount}個あります。\nそれでもプロジェクトを完了しますか？`
        );

        if (!confirmed) return;
      }

      // 完了状態にする
      this.isCompleted = true;
      this.updateCompleteButton();
      this.playCompletionAnimation();
    });

    // 最初の表示を設定
    this.updateCompleteButton();    
  }

  // 完了ボタンの表示を更新する
  private updateCompleteButton(): void {
    const completeBtn = this.element.querySelector(
      ".project-complete-btn"
    ) as HTMLButtonElement;

    const message = this.element.querySelector(
      ".project-complete-message"
    ) as HTMLParagraphElement;

    if (this.isCompleted) {
      // 完了済みの場合
      completeBtn.textContent = "✓ プロジェクト完了！";
      completeBtn.classList.add("completed");

      message.textContent =
        "このプロジェクトの道のりを振り返ってみましょう";
    } else {
      // 未完了の場合
      completeBtn.textContent = "✧ プロジェクトを完了する";
      completeBtn.classList.remove("completed");

      message.textContent =
        "タスクを振り返り、プロジェクトを完了しましょう";
    }
  }



  
  // プロジェクト完了アニメーション
  private playCompletionAnimation(): void {

    // 前回の演出をリセット
    this.element.classList.remove("project-completed");
    this.element.classList.add("project-completing");

    // 以前の発光状態を解除
    this.tasks.forEach(task => {
      task.element.classList.remove("last-completed");
    });

    // 前回の暗転レイヤーが残っていたら削除
    this.element.querySelector(".completion-darkness")?.remove();

    // 黒いレイヤーを生成
    const darkness = document.createElement("div");
    darkness.classList.add("completion-darkness");

    this.element.querySelector(".list-container")?.appendChild(darkness);

    // 完了済みタスクを取得
    const completedTasks = this.tasks
      .filter(task => task.status === "done")
      .sort((a, b) => {
        const aRect = a.element.getBoundingClientRect();
        const bRect = b.element.getBoundingClientRect();
        return bRect.bottom - aRect.bottom;
      });

    // 同じ高さのタスクをグループ化
    const completedGroups: Task[][] = [];
    const heightTolerance = 10;

    completedTasks.forEach(task => {
      const taskRect = task.element.getBoundingClientRect();

      const group = completedGroups.find(group => {
        const groupRect = group[0].element.getBoundingClientRect();

        return Math.abs(
          groupRect.bottom - taskRect.bottom
        ) <= heightTolerance;
      });

      if (group) {
        group.push(task);
      } else {
        completedGroups.push([task]);
      }
    });

    // 下から順番に星を光らせる
    const startDelay = 1000;
    const groupInterval = 250;

    completedGroups.forEach((group, index) => {
      setTimeout(() => {
        group.forEach(task => {
          task.element.classList.add("last-completed");
        });
      }, startDelay + index * groupInterval);
    });

    // 最後の星の発光が終わる時間
    const totalDuration = Math.max(
      4000,
      startDelay +
        Math.max(0, completedGroups.length - 1) * groupInterval +
        1200
    );

    setTimeout(() => {

      // ① 背景の星々を生成
      this.createStarField();

      // ② 完了状態に移行
      this.element.classList.remove("project-completing");
      this.element.classList.add("project-completed");

      // ③ 暗転レイヤーをゆっくり解除
      const darkness = this.element.querySelector(
        ".completion-darkness"
      ) as HTMLElement | null;

      if (darkness) {

        // CSSアニメーションを停止
        darkness.style.animation = "none";

        // 暗転状態を明示的に設定
        darkness.style.opacity = "1";

        // 変化に4秒かける
        darkness.style.transition =
          "opacity 4s cubic-bezier(0.42, 0, 0.58, 1)";

        // ブラウザに現在の状態を認識させる
        darkness.getBoundingClientRect();

        // 2回目の描画タイミングで透明にする
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            darkness.style.opacity = "0";
          });
        });

        // 4秒後に削除
        setTimeout(() => {
          darkness.remove();
            // 発光クラスを解除
          this.tasks.forEach(task => {
            task.element.classList.remove("last-completed");
          });
        }, 4000);

      }

    }, totalDuration);
  }






  private selectTask(task: Task): void {
    console.log("selectTaskが呼ばれたよ！");

    // まだ接続元がない場合
    if (this.selectedTask === null) {
      this.selectedTask = task;
      task.element.classList.add("selected-star");
      return;
    }

    // 同じ星をクリックした場合は選択解除
    if (this.selectedTask === task) {
      this.clearSelectedTask();
      return;
    }

    // 2つの星を接続
    const from = this.selectedTask;
    const to = task;

    // すでに接続されているか確認
    const existingIndex = this.connections.findIndex(connection =>
      (connection.from === from && connection.to === to) ||
      (connection.from === to && connection.to === from)
    );

    if (existingIndex !== -1) {
      // 既存の線があれば削除
      this.connections.splice(existingIndex, 1);
    } else {
      // 既存の線がなければ追加
      this.connections.push({ from, to });
    }

    // 線を描き直す（追加・削除どちらの場合も実行）
    this.drawConnections();


    // 前の選択状態を解除
    from.element.classList.remove("selected-star");

    // 2つ目の星を次の接続元にする
    this.selectedTask = to;
    to.element.classList.add("selected-star");
  }

  
  // 線を描画する
  private drawConnections(): void {
    
    if (!this.svg) return;

    // 古い線をいったん消す
    this.svg.innerHTML = "";

    // 発光させる線の高さを取得
    const lowerYPositions = this.connections.map(connection =>
      Math.max(connection.from.y, connection.to.y)
    );

    // 下から上の順に並べる
    const sortedYPositions = [...new Set(lowerYPositions)]
      .sort((a, b) => b - a);

    for (const connection of this.connections) {
      const fromStar = connection.from.element.querySelector(".task-star")!;
      const toStar = connection.to.element.querySelector(".task-star")!;

      const fromRect = fromStar.getBoundingClientRect();
      const toRect = toStar.getBoundingClientRect();
      const containerRect = this.svg.getBoundingClientRect();

      // 星の中心座標
      const x1 = fromRect.left + fromRect.width / 2 - containerRect.left;
      const y1 = fromRect.top + fromRect.height / 2 - containerRect.top;

      const x2 = toRect.left + toRect.width / 2 - containerRect.left;
      const y2 = toRect.top + toRect.height / 2 - containerRect.top;

      // 星の方向を決める
      const dx = x2 - x1;
      const dy = y2 - y1;
      const distance = Math.hypot(dx, dy);

      if (distance === 0) continue;

      const offset = 25;
      const unitX = dx / distance;
      const unitY = dy / distance;

      const startX = x1 + unitX * offset;
      const startY = y1 + unitY * offset;

      const endX = x2 - unitX * offset;
      const endY = y2 - unitY * offset;

      // 画面下側の星を始点にする
      const isFromLower = connection.from.y >= connection.to.y;

      const glowStartX = isFromLower ? startX : endX;
      const glowStartY = isFromLower ? startY : endY;
      const glowEndX = isFromLower ? endX : startX;
      const glowEndY = isFromLower ? endY : startY;

      const glowDistance = Math.hypot(
        glowEndX - glowStartX,
        glowEndY - glowStartY
      );

      // クリック判定用の透明な太い線
      const hitLine = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "line"
      );

      hitLine.setAttribute("x1", String(startX));
      hitLine.setAttribute("y1", String(startY));
      hitLine.setAttribute("x2", String(endX));
      hitLine.setAttribute("y2", String(endY));

      hitLine.setAttribute("stroke", "transparent");
      hitLine.setAttribute("stroke-width", "14");
      hitLine.style.pointerEvents = "stroke";
      hitLine.style.cursor = "pointer";

      hitLine.addEventListener("click", (event) => {
        event.stopPropagation();
        this.selectedConnection = connection;
        this.drawConnections();
        console.log("線が選択されたよ！");
      });

      this.svg.appendChild(hitLine);

      // 通常の接続線
      const line = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "line"
      );

      line.setAttribute("x1", String(startX));
      line.setAttribute("y1", String(startY));
      line.setAttribute("x2", String(endX));
      line.setAttribute("y2", String(endY));

      line.setAttribute("stroke", "#d6f9ff");
      line.setAttribute("stroke-width", "1.5");
      line.setAttribute("opacity", "0.7");
      line.style.pointerEvents = "none";

      this.svg.appendChild(line);
      line.classList.add("connection-base-line");

      // 発光用の線
      const glowLine = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "line"
      );

      glowLine.classList.add("connection-glow-line");

      glowLine.setAttribute("x1", String(glowStartX));
      glowLine.setAttribute("y1", String(glowStartY));
      glowLine.setAttribute("x2", String(glowEndX));
      glowLine.setAttribute("y2", String(glowEndY));

      glowLine.setAttribute("stroke", "#dcfaff");
      glowLine.setAttribute("stroke-width", "3");
      glowLine.setAttribute("stroke-linecap", "round");2
      // 線の長さを使って、最初は見えない状態にする
      glowLine.style.strokeDasharray = String(glowDistance);
      glowLine.style.strokeDashoffset = String(glowDistance);
      glowLine.style.pointerEvents = "none";

      // 線の下端の高さから発光順を決める
      const lowerY = Math.max(connection.from.y, connection.to.y);
      const groupIndex = sortedYPositions.findIndex(
        y => Math.abs(y - lowerY) < 10
      );

      // 星の発光に合わせて線の開始時間を設定
      glowLine.style.animationDelay =
        `${2500 + Math.max(0, groupIndex) * 250}ms`;

      this.svg.appendChild(glowLine);

      // 選択中の線なら削除ボタンを表示
      if (this.selectedConnection === connection) {
        const centerX = (startX + endX) / 2;
        const centerY = (startY + endY) / 2;

        const button = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "circle"
        );

        button.setAttribute("cx", String(centerX));
        button.setAttribute("cy", String(centerY));
        button.setAttribute("r", "11");
        button.setAttribute("fill", "#172b3d");
        button.setAttribute("stroke", "#E88B91");
        button.setAttribute("stroke-width", "1.5");
        button.style.cursor = "pointer";

        button.addEventListener("click", (event) => {
          event.stopPropagation();

          this.connections = this.connections.filter(
            item => item !== connection
          );

          this.selectedConnection = null;
          this.drawConnections();
        });

        this.svg.appendChild(button);

        const cross = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "text"
        );

        cross.setAttribute("x", String(centerX));
        cross.setAttribute("y", String(centerY));
        cross.setAttribute("text-anchor", "middle");
        cross.setAttribute("dominant-baseline", "central");
        cross.setAttribute("fill", "#E88B91");
        cross.setAttribute("font-size", "15");
        cross.textContent = "×";
        cross.style.pointerEvents = "none";

        this.svg.appendChild(cross);
      }
    }
    
  }


  private clearSelectedTask(): void {
    this.selectedTask?.element.classList.remove("selected-star");
    this.selectedTask = null;
  }


  private updateCanvasHeight(): void {
    const container = this.element.querySelector(
      ".list-container"
    ) as HTMLElement;

    if (!container) return;

    // 最低でも画面1画面分の高さを確保
    const minHeight = window.innerHeight;

    // 星の一番下の位置を調べる
    let maxBottom = 0;

    for (const task of this.tasks) {
      const bottom = task.y + task.element.offsetHeight;

      if (bottom > maxBottom) {
        maxBottom = bottom;
      }
    }

    // 星の下に余白を追加
    const bottomMargin = 120;

    // 必要なキャンバスの高さ
    const newHeight = Math.max(
      minHeight,
      maxBottom + bottomMargin
    );

    container.style.boxSizing = "border-box";
    container.style.height = `${newHeight}px`;
  }




  addTask(title:string):void{
   //確認用の処理
    const task = new Task(
      title,
      this.removeTask.bind(this),
      () => this.isConnectMode,
      this.selectTask.bind(this),
      () => {
        this.updateCanvasHeight();
        this.drawConnections();
      }
    );

   //Listの配列に入れる
   this.tasks.push(task);
   
   //画面に追加する
   const ul=this.element.querySelector(".list-container")!;
   ul.appendChild(task.element);
   this.updateCanvasHeight();
  }

  removeTask(task:Task):void{
    // 削除する星に関係する接続をすべて削除
    this.connections=this.connections.filter(
      connection =>
        connection.from!==task&&
      connection.to!==task
    );

    // 削除する星が選択中の接続元なら解除
    if (this.selectedTask === task) {
      this.clearSelectedTask();
    }


    // タスクのデータを削除
    this.tasks = this.tasks.filter(t => t !== task);

    // 画面から星を削除
    task.element.remove();

    // キャンバスの高さを再計算
    this.updateCanvasHeight();

    // 残った接続線を描き直す
    this.drawConnections();
  }

  // 星空を生成する
  private createStarField(): void {
    const container = this.element.querySelector(
      ".list-container"
    ) as HTMLElement;

    if (!container) {
      console.error("list-containerが見つかりません");
      return;
    }

    // すでに星空があれば重複して生成しない
    if (container.querySelector(".star-field")) return;

    const starField = document.createElement("div");
    starField.classList.add("star-field");

    const starCount = 650;

    // 中心に集まりやすい乱数
    const randomNormal = (): number => {
      const u = Math.random();
      const v = Math.random();

      return Math.sqrt(-2 * Math.log(u)) *
        Math.cos(2 * Math.PI * v);
    };

    for (let i = 0; i < starCount; i++) {
      const star = document.createElement("span");
      star.classList.add("star-point");

      let x: number;
      let y: number;

      do {
        x = 50 + randomNormal() * 22;
        y = 50 + randomNormal() * 22;
      } while (x < 0 || x > 100 || y < 0 || y > 100);

      const size = 0.6 + Math.random() * 0.8;
      const opacity = 0.3 + Math.random() * 0.7;

      star.style.left = `${x}%`;
      star.style.top = `${y}%`;
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.opacity = `${opacity}`;

      starField.appendChild(star);
    }

    // 星空をタスク表示領域に追加
    container.prepend(starField);

    console.log("星空を生成しました", starField.children.length);
  }
  
}

class Project{
  lists:List[];
  selectedList:List |null;

  constructor(){
    this.lists=[];
    this.selectedList=null;
  }

  addList(list:List){
    this.lists.push(list);

    if(this.selectedList===null){
      this.selectedList=list;
    }
  }

  removeList(list:List){
    this.lists=this.lists.filter(item=>item!==list);
  }
}



class ListForm {
  project: Project;
  form: HTMLFormElement;
  formTitle: HTMLInputElement;
  formDescription: HTMLTextAreaElement;
  listMenu: HTMLUListElement;
  showFormBtn: HTMLButtonElement;

  constructor(project: Project) {
    this.project = project;
    this.form = document.querySelector("#list-form")!;
    this.formTitle = document.querySelector("#form-title")!;
    this.formDescription = document.querySelector("#form-description")!;
    this.listMenu = document.querySelector("#list-menu")!;
    this.showFormBtn = document.querySelector("#show-list-form")!;

    this.event();
  }

  private event(): void {
    this.form.addEventListener("submit", this.submit.bind(this));

    this.showFormBtn.addEventListener("click", () => {
      this.form.classList.toggle("hidden");
    });
  }

  private submit(event: Event): void {
    event.preventDefault();

    const list = new List(
      this.formTitle.value,
      this.formDescription.value
    );

    this.project.addList(list);
    this.addListMenu(list);
    this.selectList(list);

    this.clearInputs();
    this.form.classList.add("hidden");
  }

  private selectList(list: List): void {
    this.project.selectedList = list;

    const items = this.listMenu.querySelectorAll("li");
    items.forEach(item => {
      item.classList.remove("active");
    });

    const selectedItem = Array.from(items).find(
      item => item.textContent === list.title
    );

    selectedItem?.classList.add("active");

    const container = document.querySelector("#container")!;
    container.innerHTML = "";
    container.appendChild(list.element);
  }

  private addListMenu(list: List): void {
    const item = document.createElement("li");
    item.textContent = list.title;

    item.addEventListener("click", () => {
      this.selectList(list);
    });

    this.listMenu.appendChild(item);
  }

  private clearInputs(): void {
    this.formTitle.value = "";
    this.formDescription.value = "";
  }
}





class TaskForm {
  project: Project;
  form: HTMLFormElement;
  formTitle: HTMLInputElement;
  editingTask: Task | null = null;

  formHeading: HTMLElement;
  formBtn: HTMLButtonElement;

  constructor(project: Project) {
    this.project = project;

    this.form = document.querySelector(".task-form")!;
    this.formTitle = document.querySelector(".task-form-title")!;
    this.formHeading = document.querySelector(".task-sidebar h2")!;
    this.formBtn = document.querySelector(".task-form-btn")!;

    this.event();
  }

  private event(): void {
    // フォーム送信
    this.form.addEventListener("submit", this.submit.bind(this));

    // Taskから編集開始の通知を受け取る
    document.addEventListener("task-edit", (event) => {
      const customEvent = event as CustomEvent<Task>;
      this.startEdit(customEvent.detail);
    });
  }

  // 編集モードに切り替える
  private startEdit(task: Task): void {
    this.editingTask = task;
    this.formTitle.value = task.title;

    this.formHeading.textContent = "タスクを編集";
    this.formBtn.textContent = "更新";

    document.querySelector(".task-sidebar")!
      .classList.add("edit-mode");

    this.formTitle.focus();
    this.formTitle.select();
  }

  private submit(event: Event): void {
    event.preventDefault();

    const title = this.formTitle.value.trim();

    if (title === "") return;

    // 編集モードの場合
    if (this.editingTask !== null) {
      this.editingTask.updateTitle(title);

      this.editingTask = null;
      this.resetForm();

      return;
    }

    // 追加モードの場合
    const selectedList = this.project.selectedList;

    if (selectedList === null) {
      return;
    }

    selectedList.addTask(title);

    this.resetForm();
  }

  // フォームを追加モードに戻す
  private resetForm(): void {
    this.formTitle.value = "";
    this.formHeading.textContent = "タスク追加";
    this.formBtn.textContent = "＋";

    document.querySelector(".task-sidebar")!
      .classList.remove("edit-mode");
  }
}







const project = new Project();
new ListForm(project);
new TaskForm(project);