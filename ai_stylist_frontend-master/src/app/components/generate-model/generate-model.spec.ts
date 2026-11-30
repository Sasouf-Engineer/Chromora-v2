import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GenerateModel } from './generate-model';

describe('GenerateModel', () => {
  let component: GenerateModel;
  let fixture: ComponentFixture<GenerateModel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GenerateModel]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GenerateModel);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
