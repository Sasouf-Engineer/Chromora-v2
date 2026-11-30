import { AfterViewInit, Component, ElementRef, ViewChild } from '@angular/core';
import { Canvas, Circle, Line } from 'fabric';

interface Point {
  x: number;
  y: number;
}

interface Joint {
  name: string;
  pos: Point;
  parent?: string;
  children: string[];
  fabricObj: Circle;
  restLocalOffset: Point; // local offset from parent in rest pose
}

interface Limb {
  start: string;
  end: string;
  fabricObj: Line;
  length: number;
}

@Component({
  selector: 'app-stickman-canvas',
  standalone: true,
  template: `<canvas #canvasEl></canvas>`,
  styles: [`
    canvas { 
      border: 1px solid #ccc; 
      width: 100%; 
      height: 100%; 
      display: block; 
    }
  `]
})
export class StickmanCanvas implements AfterViewInit {
  @ViewChild('canvasEl') canvasEl!: ElementRef<HTMLCanvasElement>;
  private canvas!: Canvas;
  private joints = new Map<string, Joint>();
  private limbs: Limb[] = [];
  private head!: Circle;
  private isDragging = false;
  private draggedJoint: string | null = null;

  ngAfterViewInit() {
    this.canvas = new Canvas(this.canvasEl.nativeElement, {
      width: 600,
      height: 400,
      backgroundColor: '#f9f9f9',
      selection: false,
      perPixelTargetFind: true,
      targetFindTolerance: 8
    });

    this.createStickman();
    this.setupEvents();
  }

  private createStickman() {
    const rootPos = { x: 300, y: 240 };
    
    const jointDefs: Record<string, { pos: Point; parent?: string }> = {
      root: { pos: rootPos },
      torsoMid: { pos: { x: 0, y: -40 }, parent: 'root' },
      body: { pos: { x: 0, y: -40 }, parent: 'torsoMid' },
      head: { pos: { x: 0, y: -20 }, parent: 'body' },
      armTopLeft: { pos: { x: -50, y: 25 }, parent: 'body' },
      armBottomLeft: { pos: { x: -25, y: 50 }, parent: 'armTopLeft' },
      armTopRight: { pos: { x: 50, y: 25 }, parent: 'body' },
      armBottomRight: { pos: { x: 25, y: 50 }, parent: 'armTopRight' },
      legTopLeft: { pos: { x: -20, y: 80 }, parent: 'root' },
      legBottomLeft: { pos: { x: -10, y: 80 }, parent: 'legTopLeft' },
      legTopRight: { pos: { x: 20, y: 80 }, parent: 'root' },
      legBottomRight: { pos: { x: 10, y: 80 }, parent: 'legTopRight' }
    };

    const joints: Record<string, Joint> = {};
    for (const [name, def] of Object.entries(jointDefs)) {
      let absPos: Point;
      if (def.parent) {
        const parent = joints[def.parent];
        absPos = {
          x: parent.pos.x + def.pos.x,
          y: parent.pos.y + def.pos.y
        };
      } else {
        absPos = def.pos;
      }

      // 🔴 ALL JOINTS RED
      const circle = new Circle({
        radius: 6,
        left: absPos.x - 6,
        top: absPos.y - 6,
        fill: 'red', // ← changed to red
        stroke: '#000',
        strokeWidth: 1,
        selectable: true,
        hasControls: false,
        hoverCursor: 'move',
        lockScalingX: true,
        lockScalingY: true,
        lockRotation: true
      });

      joints[name] = {
        name,
        pos: absPos,
        parent: def.parent,
        children: [],
        fabricObj: circle,
        restLocalOffset: def.parent ? { ...def.pos } : { x: 0, y: 0 }
      };
    }

    for (const [name, joint] of Object.entries(joints)) {
      if (joint.parent) {
        joints[joint.parent].children.push(name);
      }
    }

    // 🖌️ Add limbs FIRST (so they appear behind joints)
    const connections = [
      ['root', 'torsoMid'],
      ['torsoMid', 'body'],
      ['body', 'head'],
      ['body', 'armTopLeft'],
      ['armTopLeft', 'armBottomLeft'],
      ['body', 'armTopRight'],
      ['armTopRight', 'armBottomRight'],
      ['root', 'legTopLeft'],
      ['legTopLeft', 'legBottomLeft'],
      ['root', 'legTopRight'],
      ['legTopRight', 'legBottomRight']
    ];

    connections.forEach(([start, end]) => {
      const j1 = joints[start];
      const j2 = joints[end];
      const length = Math.hypot(j2.pos.x - j1.pos.x, j2.pos.y - j1.pos.y);
      
      const line = new Line([j1.pos.x, j1.pos.y, j2.pos.x, j2.pos.y], {
        stroke: '#000',
        strokeWidth: 10,
        selectable: false,
        evented: false,
        strokeLineCap: 'round'
      });

      this.canvas.add(line);
      this.limbs.push({ start, end, fabricObj: line, length });
    });

    // 👤 Add head SECOND (still behind joints)
    const headJoint = joints['head'];
    this.head = new Circle({
      radius: 20,
      left: headJoint.pos.x - 20,
      top: headJoint.pos.y - 20,
      fill: 'none',
      stroke: '#000',
      strokeWidth: 10,
      selectable: false,
      evented: false
    });
    this.canvas.add(this.head);

    // 🔴 Add JOINTS LAST → they appear ON TOP
    Object.values(joints).forEach(joint => {
      this.joints.set(joint.name, joint);
      this.canvas.add(joint.fabricObj);
    });

    this.canvas.renderAll();
  }

  private setupEvents() {
    this.canvas.on('mouse:down', (opt) => {
      for (const [name, joint] of this.joints) {
        if (opt.target === joint.fabricObj) {
          this.draggedJoint = name;
          this.isDragging = true;
          return;
        }
      }
    });

    this.canvas.on('object:moving', () => {
      if (!this.draggedJoint || !this.isDragging) return;

      const joint = this.joints.get(this.draggedJoint)!;
      const newX = joint.fabricObj.left! + 6;
      const newY = joint.fabricObj.top! + 6;

      if (this.draggedJoint === 'root') {
        const dx = newX - joint.pos.x;
        const dy = newY - joint.pos.y;
        this.translateAll(dx, dy);
      } else if (this.isEndEffector(this.draggedJoint)) {
        this.solveIK(this.draggedJoint, newX, newY);
      } else {
        const parent = this.joints.get(joint.parent!)!;
        const limb = this.limbs.find(l =>
          (l.start === joint.parent && l.end === this.draggedJoint) ||
          (l.end === joint.parent && l.start === this.draggedJoint)
        )!;

        const angle = Math.atan2(newY - parent.pos.y, newX - parent.pos.x);
        const constrainedX = parent.pos.x + Math.cos(angle) * limb.length;
        const constrainedY = parent.pos.y + Math.sin(angle) * limb.length;

        joint.pos = { x: constrainedX, y: constrainedY };
        joint.fabricObj.set({ left: constrainedX - 6, top: constrainedY - 6 }).setCoords();

        this.rotateSubtree(this.draggedJoint);
      }

      this.updateLimbs();
      this.canvas.renderAll();
    });

    this.canvas.on('mouse:up', () => {
      this.isDragging = false;
      this.draggedJoint = null;
    });
  }

  private isEndEffector(name: string): boolean {
    return ['armBottomLeft', 'armBottomRight', 'legBottomLeft', 'legBottomRight'].includes(name);
  }

  private solveIK(endName: string, targetX: number, targetY: number) {
    const end = this.joints.get(endName)!;
    const middleName = end.parent!;
    const middle = this.joints.get(middleName)!;
    const upperName = middle.parent!;
    const upper = this.joints.get(upperName)!;

    const upperLimb = this.limbs.find(l => 
      (l.start === upperName && l.end === middleName) ||
      (l.end === upperName && l.start === middleName)
    )!;
    const lowerLimb = this.limbs.find(l => 
      (l.start === middleName && l.end === endName) ||
      (l.end === middleName && l.start === endName)
    )!;

    const upperLen = upperLimb.length;
    const lowerLen = lowerLimb.length;
    const dist = Math.hypot(targetX - upper.pos.x, targetY - upper.pos.y);

    let tx = targetX;
    let ty = targetY;
    if (dist > upperLen + lowerLen) {
      const angle = Math.atan2(ty - upper.pos.y, tx - upper.pos.x);
      tx = upper.pos.x + Math.cos(angle) * (upperLen + lowerLen);
      ty = upper.pos.y + Math.sin(angle) * (upperLen + lowerLen);
    }

    if (dist >= Math.abs(upperLen - lowerLen)) {
      const cosA = (upperLen * upperLen + dist * dist - lowerLen * lowerLen) / (2 * upperLen * dist);
      const angleToTarget = Math.atan2(ty - upper.pos.y, tx - upper.pos.x);
      const angleOffset = Math.acos(Math.max(-1, Math.min(1, cosA)));

      const cross = (middle.pos.x - upper.pos.x) * (ty - upper.pos.y) - 
                    (middle.pos.y - upper.pos.y) * (tx - upper.pos.x);
      const bend = cross >= 0 ? -1 : 1;

      const midAngle = angleToTarget + bend * angleOffset;
      const mx = upper.pos.x + Math.cos(midAngle) * upperLen;
      const my = upper.pos.y + Math.sin(midAngle) * upperLen;

      middle.pos = { x: mx, y: my };
      middle.fabricObj.set({ left: mx - 6, top: my - 6 }).setCoords();
    }

    end.pos = { x: tx, y: ty };
    end.fabricObj.set({ left: tx - 6, top: ty - 6 }).setCoords();
  }

  private translateAll(dx: number, dy: number) {
    for (const joint of this.joints.values()) {
      joint.pos.x += dx;
      joint.pos.y += dy;
      joint.fabricObj.set({ left: joint.pos.x - 6, top: joint.pos.y - 6 }).setCoords();
    }
  }

  private rotateSubtree(jointName: string) {
    const joint = this.joints.get(jointName)!;
    if (!joint.parent) return;

    const parent = this.joints.get(joint.parent)!;
    const restVec = joint.restLocalOffset;
    const currVec = { x: joint.pos.x - parent.pos.x, y: joint.pos.y - parent.pos.y };

    const restAngle = Math.atan2(restVec.y, restVec.x);
    const currAngle = Math.atan2(currVec.y, currVec.x);
    const rotationDelta = currAngle - restAngle;

    this.updateChildrenWithRotation(joint, rotationDelta);
  }

  private updateChildrenWithRotation(parentJoint: Joint, rotationDelta: number) {
    for (const childName of parentJoint.children) {
      const child = this.joints.get(childName)!;
      const rotated = this.rotateVector(child.restLocalOffset, rotationDelta);
      const newPos = {
        x: parentJoint.pos.x + rotated.x,
        y: parentJoint.pos.y + rotated.y
      };

      child.pos = newPos;
      child.fabricObj.set({ left: newPos.x - 6, top: newPos.y - 6 }).setCoords();
      this.updateChildrenWithRotation(child, rotationDelta);
    }
  }

  private rotateVector(v: Point, angle: number): Point {
    return {
      x: v.x * Math.cos(angle) - v.y * Math.sin(angle),
      y: v.x * Math.sin(angle) + v.y * Math.cos(angle)
    };
  }

  private updateLimbs() {
    this.limbs.forEach(limb => {
      const start = this.joints.get(limb.start)!;
      const end = this.joints.get(limb.end)!;
      limb.fabricObj.set({ x1: start.pos.x, y1: start.pos.y, x2: end.pos.x, y2: end.pos.y });
    });

    const headJoint = this.joints.get('head')!;
    this.head.set({ left: headJoint.pos.x - 20, top: headJoint.pos.y - 20 });
  }


  public getAsBase64():string{
    return this.canvas.toDataURL({format:'png',quality:1.0, multiplier:1.0});
  } 
}