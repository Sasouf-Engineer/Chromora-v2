import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AiStylist } from './ai-stylist';

describe('AiStylist', () => {
  let component: AiStylist;
  let fixture: ComponentFixture<AiStylist>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AiStylist]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AiStylist);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
