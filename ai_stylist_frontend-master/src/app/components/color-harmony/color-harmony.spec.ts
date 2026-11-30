import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ColorHarmony } from './color-harmony';

describe('ColorHarmony', () => {
  let component: ColorHarmony;
  let fixture: ComponentFixture<ColorHarmony>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ColorHarmony]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ColorHarmony);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
