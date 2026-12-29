import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PublicationsComponent } from './publications.component';
import { COMPANY_LINKS } from '../../config/profile-links';

describe('PublicationsComponent', () => {
  let component: PublicationsComponent;
  let fixture: ComponentFixture<PublicationsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PublicationsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PublicationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('open-source catalogue', () => {
    it('initialises filters with "All" first plus every distinct category', () => {
      expect(component.availableCategories[0]).toBe('All');
      const distinct = new Set(component.openSourceProjects.map(p => p.category));
      distinct.forEach(cat => expect(component.availableCategories).toContain(cat));
      expect(component.availableCategories.length).toBe(distinct.size + 1);
    });

    it('shows every project by default', () => {
      expect(component.selectedCategory).toBe('All');
      expect(component.filteredProjects.length).toBe(component.openSourceProjects.length);
    });

    it('filters projects down to a single category', () => {
      component.filterByCategory('Maven Central');
      expect(component.selectedCategory).toBe('Maven Central');
      expect(component.filteredProjects.length).toBeGreaterThan(0);
      expect(component.filteredProjects.every(p => p.category === 'Maven Central')).toBeTrue();
    });

    it('restores the full list when filtering back to "All"', () => {
      component.filterByCategory('NPM');
      component.filterByCategory('All');
      expect(component.filteredProjects.length).toBe(component.openSourceProjects.length);
    });

    it('gives every project a non-empty link, title and category', () => {
      component.openSourceProjects.forEach(p => {
        expect(p.title.trim().length).toBeGreaterThan(0);
        expect(p.link).toMatch(/^https?:\/\//);
        expect(['NPM', 'Maven Central', 'GitHub', 'PyPI']).toContain(p.category);
      });
    });

    it('has unique project ids', () => {
      const ids = component.openSourceProjects.map(p => p.id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe('Salesforce quest cards', () => {
    it('renders the Salesforce quest card linked to the official site', () => {
      const card: HTMLElement = fixture.nativeElement.querySelector('.salesforce-card');
      expect(card).toBeTruthy();

      const badge = card.querySelector('a.world-salesforce') as HTMLAnchorElement;
      expect(badge).toBeTruthy();
      expect(badge.getAttribute('href')).toBe(COMPANY_LINKS.salesforce);
      expect(badge.getAttribute('target')).toBe('_blank');
      expect(badge.getAttribute('rel')).toContain('noopener');
    });

    it('keeps the two time reductions and platform metrics with the right projects', () => {
      const cards: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.salesforce-card'));
      const project = (title: string) => cards.find(card => card.querySelector('strong')?.textContent?.includes(title))?.textContent;
      expect(cards.length).toBe(4);
      expect(project('Synthetic Calling')).toContain('95% less time to detect production issues');
      expect(project('Synthetic Calling')).toContain('every 10 minutes');
      expect(project('Neon')).toContain('72% less time to investigate alerts');
      expect(project('Billing')).toContain('regional taxes');
      expect(project('Billing')).not.toContain('10K+');
      expect(project('Thunderbird')).toContain('Do Not Contact');
      expect(cards.some(card => card.textContent?.includes('65%'))).toBeFalse();
      expect(fixture.nativeElement.querySelector('.walmart-card').textContent).toContain('65%');
    });

    it('exposes the company links to the template', () => {
      expect(component.companyLinks).toBe(COMPANY_LINKS);
    });
  });

});
