import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RateOutfit } from './rate-outfit';

describe('RateOutfit', () => {
  let component: RateOutfit;
  let fixture: ComponentFixture<RateOutfit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RateOutfit]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RateOutfit);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
