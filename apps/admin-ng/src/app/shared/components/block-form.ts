import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BlockField, ICON_CHOICES } from '@core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { QuillEditorComponent } from 'ngx-quill';

import { ImageField } from './image-field';

/** Formulir isian satu bagian halaman, dibangun dari daftar field (lihat core/blocks.ts). Bisa bersarang untuk daftar. */
@Component({
  selector: 'app-block-form',
  template: `
    @for (f of fields(); track f.key) {
      <nz-form-item>
        @if (f.kind !== 'switch') {
          <nz-form-label>{{ f.label }}</nz-form-label>
        }
        <nz-form-control [nzExtra]="f.hint">
          @switch (f.kind) {
            @case ('text') {
              <input nz-input [(ngModel)]="data()[f.key]" [ngModelOptions]="{ standalone: true }" [placeholder]="f.placeholder ?? ''" />
            }
            @case ('textarea') {
              <textarea nz-input rows="3" [(ngModel)]="data()[f.key]" [ngModelOptions]="{ standalone: true }" [placeholder]="f.placeholder ?? ''"
                cdkTextareaAutosize cdkAutosizeMinRows="2" cdkAutosizeMaxRows="8"></textarea>
            }
            @case ('rich') {
              <quill-editor class="rich" [(ngModel)]="data()[f.key]" [ngModelOptions]="{ standalone: true }" format="html" [modules]="quillModules"
                placeholder="Tulis di sini…" />
            }
            @case ('image') {
              <app-image-field [label]="f.label" [(value)]="data()[f.key]" />
            }
            @case ('switch') {
              <nz-switch [(ngModel)]="data()[f.key]" [ngModelOptions]="{ standalone: true }" /> <span class="ml-sm">{{ f.label }}</span>
            }
            @case ('icon') {
              <nz-select [(ngModel)]="data()[f.key]" [ngModelOptions]="{ standalone: true }" nzShowSearch nzAllowClear nzPlaceHolder="Pilih ikon"
                [nzCustomTemplate]="iconTpl" class="icon-select">
                @for (o of icons; track o.value) {
                  <nz-option nzCustomContent [nzValue]="o.value" [nzLabel]="o.label"><i [class]="iconClass(o.value)"></i> {{ o.label }}</nz-option>
                }
              </nz-select>
              <ng-template #iconTpl let-o><i [class]="iconClass(o.nzValue)"></i> {{ o.nzLabel }}</ng-template>
            }
            @case ('list') {
              <div class="list" cdkDropList (cdkDropListDropped)="move(f, $event)">
                @for (it of listOf(f); track $index; let i = $index) {
                  <div class="item" cdkDrag>
                    <div class="item-head" (click)="toggle(f, i)">
                      <nz-icon nzType="holder" class="handle" cdkDragHandle (click)="$event.stopPropagation()" />
                      <span class="no">{{ i + 1 }}</span>
                      <span class="item-title">{{ itemTitle(f, it) || f.item + ' ' + (i + 1) }}</span>
                      <button nz-button nzType="text" nzSize="small" type="button" nz-tooltip nzTooltipTitle="Gandakan" (click)="dup(f, i); $event.stopPropagation()">
                        <nz-icon nzType="copy" />
                      </button>
                      <button nz-button nzType="text" nzSize="small" nzDanger type="button" nz-popconfirm nzPopconfirmTitle="Hapus item ini?" nzOkText="Hapus"
                        nzCancelText="Batal" (nzOnConfirm)="del(f, i)" (click)="$event.stopPropagation()">
                        <nz-icon nzType="delete" />
                      </button>
                      <nz-icon [nzType]="isOpen(f, i) ? 'up' : 'down'" class="caret" />
                    </div>
                    @if (isOpen(f, i)) {
                      <div class="item-body">
                        <app-block-form [fields]="f.fields ?? []" [data]="it" />
                      </div>
                    }
                  </div>
                }
              </div>
              @if (!f.max || listOf(f).length < f.max) {
                <button nz-button nzType="dashed" nzBlock type="button" (click)="add(f)"><nz-icon nzType="plus" /> Tambah {{ (f.item ?? 'item').toLowerCase() }}</button>
              }
            }
          }
        </nz-form-control>
      </nz-form-item>
    }
  `,
  styles: `
    :host { display: block; }
    .rich { display: block; }
    :host ::ng-deep .rich .ql-editor { min-height: 90px; font-size: 14px; }
    .icon-select { width: 100%; }
    .list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 8px; }
    .item { border: 1px solid #e8e8e8; border-radius: 8px; background: #fff; }
    .item-head { display: flex; align-items: center; gap: 8px; padding: 6px 10px; cursor: pointer; user-select: none; }
    .item-head:hover { background: #fafafa; }
    .handle { cursor: grab; color: #999; }
    .no { background: #f0f0f0; border-radius: 10px; font-size: 11px; padding: 0 7px; }
    .item-title { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
    .caret { color: #999; }
    .item-body { padding: 12px 14px 0; border-top: 1px solid #f0f0f0; }
    .cdk-drag-preview { box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15); }
    .cdk-drag-placeholder { opacity: 0.3; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    NzSwitchModule,
    NzButtonModule,
    NzIconModule,
    NzPopconfirmModule,
    NzTooltipModule,
    QuillEditorComponent,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    CdkTextareaAutosize,
    ImageField,
  ],
})
export class BlockForm {
  private cdr = inject(ChangeDetectorRef);
  fields = input.required<BlockField[]>();
  data = input.required<Record<string, any>>();
  icons = ICON_CHOICES;
  private open = new Set<string>();
  quillModules = {
    toolbar: [['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['link'], ['clean']],
  };

  iconClass(v: string): string {
    return v?.includes('fab') ? `fab ${v.replace(' fab', '')}` : `fa ${v}`;
  }

  listOf(f: BlockField): Record<string, any>[] {
    const d = this.data();
    if (!Array.isArray(d[f.key])) d[f.key] = [];
    return d[f.key];
  }

  itemTitle(f: BlockField, it: Record<string, any>): string {
    const v = f.titleKey ? it[f.titleKey] : '';
    return String(v ?? '').replace(/<[^>]*>/g, '').slice(0, 80);
  }

  isOpen(f: BlockField, i: number): boolean {
    return this.open.has(`${f.key}:${i}`);
  }

  toggle(f: BlockField, i: number): void {
    const k = `${f.key}:${i}`;
    if (this.open.has(k)) this.open.delete(k);
    else this.open.add(k);
  }

  add(f: BlockField): void {
    const list = this.listOf(f);
    list.push({});
    this.open.add(`${f.key}:${list.length - 1}`);
    this.cdr.markForCheck();
  }

  dup(f: BlockField, i: number): void {
    const list = this.listOf(f);
    list.splice(i + 1, 0, structuredClone(list[i]));
    this.open.clear();
    this.cdr.markForCheck();
  }

  del(f: BlockField, i: number): void {
    this.listOf(f).splice(i, 1);
    this.open.clear();
    this.cdr.markForCheck();
  }

  move(f: BlockField, e: CdkDragDrop<unknown>): void {
    moveItemInArray(this.listOf(f), e.previousIndex, e.currentIndex);
    this.open.clear();
    this.cdr.markForCheck();
  }
}
