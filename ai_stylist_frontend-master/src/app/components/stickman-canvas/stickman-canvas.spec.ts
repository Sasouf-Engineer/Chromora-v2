import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StickmanCanvas } from './stickman-canvas';

describe('StickmanCanvas', () => {
  let component: StickmanCanvas;
  let fixture: ComponentFixture<StickmanCanvas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StickmanCanvas]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StickmanCanvas);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
