import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MimickPose } from './mimick-pose';

describe('MimickPose', () => {
  let component: MimickPose;
  let fixture: ComponentFixture<MimickPose>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MimickPose]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MimickPose);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
