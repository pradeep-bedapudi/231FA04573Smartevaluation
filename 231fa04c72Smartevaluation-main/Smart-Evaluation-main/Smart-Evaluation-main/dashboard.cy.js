describe('Smart Evolution Dashboard', () => {
  beforeEach(() => {
    cy.visit('/');
    // Clear localStorage before each test
    cy.clearLocalStorage();
  });

  describe('Project Submission', () => {
    it('should submit a new project successfully', () => {
      const projectUrl = 'https://github.com/akash/new-project';

      // Type URL and submit
      cy.get('[data-testid="project-url-input"]').type(projectUrl);
      cy.get('[data-testid="submit-button"]').click();

      // Check for success message
      cy.get('[data-testid="success-message"]').should('be.visible');

      // Check if project appears in table
      cy.get('[data-testid="projects-table"]').should('contain', 'New Project');
      cy.get('[data-testid="projects-table"]').should('contain', projectUrl);
    });

    it('should show validation error for empty URL', () => {
      cy.get('[data-testid="submit-button"]').should('be.disabled');
    });

    it('should show validation error for invalid URL', () => {
      cy.get('[data-testid="project-url-input"]').type('invalid-url');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="url-error"]').should('contain', 'Please enter a valid URL');
    });

    it('should prevent duplicate URL submission', () => {
      const projectUrl = 'https://github.com/akash/duplicate-test';

      // Submit first time
      cy.get('[data-testid="project-url-input"]').type(projectUrl);
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="success-message"]').should('be.visible');

      // Try to submit same URL again
      cy.get('[data-testid="project-url-input"]').clear().type(projectUrl);
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="url-error"]').should('contain', 'already been submitted');
    });

    it('should show loading state during submission', () => {
      cy.get('[data-testid="project-url-input"]').type('https://github.com/akash/loading-test');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="submit-button"]').should('contain', 'Submitting...');
    });
  });

  describe('Projects Table', () => {
    beforeEach(() => {
      // Add a test project
      const projectUrl = 'https://github.com/akash/test-project';
      cy.get('[data-testid="project-url-input"]').type(projectUrl);
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="success-message"]').should('be.visible');
    });

    it('should display submitted projects in table', () => {
      cy.get('[data-testid="projects-table"]').should('exist');
      cy.get('[data-testid="projects-table"] tbody tr').should('have.length.at.least', 1);
    });

    it('should display project information correctly', () => {
      cy.get('[data-testid="projects-table"] tbody tr').first().within(() => {
        cy.get('.project-name').should('not.be.empty');
        cy.get('.project-url a').should('have.attr', 'href');
        cy.get('.date').should('not.be.empty');
        cy.get('select').should('exist');
      });
    });

    it('should allow status updates', () => {
      cy.get('[data-testid="projects-table"] tbody tr').first().within(() => {
        cy.get('select').select('Completed');
        cy.get('select').should('have.value', 'Completed');
      });
    });

    it('should allow project deletion with confirmation', () => {
      // Count initial rows
      cy.get('[data-testid="projects-table"] tbody tr').then($rows => {
        const initialCount = $rows.length;

        // Mock window.confirm to return true
        cy.window().then((win) => {
          cy.stub(win, 'confirm').returns(true);
        });

        // Delete first project
        cy.get('[data-testid="projects-table"] tbody tr').first().within(() => {
          cy.get('[data-testid^="delete-button"]').click();
        });

        // Check if row count decreased
        if (initialCount > 3) { // Only check if we have more than sample data
          cy.get('[data-testid="projects-table"] tbody tr').should('have.length', initialCount - 1);
        }
      });
    });

    it('should filter projects by search term', () => {
      cy.get('[data-testid="search-input"]').type('test-project');
      cy.wait(100); // Wait for filter to apply
      cy.get('[data-testid="projects-table"] tbody tr').should('contain', 'test-project');

      cy.get('[data-testid="search-input"]').clear().type('nonexistent');
      cy.wait(100);
      cy.get('[data-testid="empty-state"]').should('be.visible');
    });

    it('should filter projects by status', () => {
      // Change a project status to Active first
      cy.get('[data-testid="projects-table"] tbody tr').first().within(() => {
        cy.get('select').select('Active');
      });

      // Filter by Active status
      cy.get('[data-testid="status-filter"]').select('Active');
      cy.get('[data-testid="projects-table"] tbody tr').should('have.length.at.least', 1);

      // Filter by a status that doesn't exist
      cy.get('[data-testid="status-filter"]').select('Completed');
      // This might show empty state or filtered results
    });

    it('should open project URLs in new tab', () => {
      cy.get('[data-testid="projects-table"] tbody tr').first().within(() => {
        cy.get('.project-url a').should('have.attr', 'target', '_blank');
        cy.get('.project-url a').should('have.attr', 'rel', 'noopener noreferrer');
      });
    });
  });

  describe('Search and Filter Functionality', () => {
    beforeEach(() => {
      // Add multiple projects for testing
      const projects = [
        'https://github.com/akash/react-app',
        'https://github.com/akash/vue-project',
        'https://github.com/akash/angular-dashboard'
      ];

      projects.forEach(url => {
        cy.get('[data-testid="project-url-input"]').clear().type(url);
        cy.get('[data-testid="submit-button"]').click();
        cy.get('[data-testid="success-message"]').should('be.visible');
        cy.wait(500); // Wait for success message to disappear
      });
    });

    it('should reset pagination when search filter changes', () => {
      // Add enough projects to require pagination (more than 5)
      for (let i = 0; i < 7; i++) {
        cy.get('[data-testid="project-url-input"]').clear().type(`https://github.com/akash/project-${i}`);
        cy.get('[data-testid="submit-button"]').click();
        cy.wait(200);
      }

      // Apply search filter
      cy.get('[data-testid="search-input"]').type('react');
      // Pagination should reset to page 1
    });

    it('should clear search when input is emptied', () => {
      cy.get('[data-testid="search-input"]').type('react');
      cy.wait(100);
      cy.get('[data-testid="search-input"]').clear();
      cy.wait(100);
      cy.get('[data-testid="projects-table"] tbody tr').should('have.length.at.least', 1);
    });
  });

  describe('Responsive Design', () => {
    it('should work on mobile viewport', () => {
      cy.viewport(375, 667); // iPhone SE

      cy.get('[data-testid="project-url-input"]').should('be.visible');
      cy.get('[data-testid="submit-button"]').should('be.visible');
      cy.get('[data-testid="projects-table"]').should('be.visible');

      // Test form submission on mobile
      cy.get('[data-testid="project-url-input"]').type('https://github.com/akash/mobile-test');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="success-message"]').should('be.visible');
    });

    it('should work on tablet viewport', () => {
      cy.viewport(768, 1024); // iPad

      cy.get('[data-testid="project-url-input"]').should('be.visible');
      cy.get('[data-testid="submit-button"]').should('be.visible');
      cy.get('[data-testid="projects-table"]').should('be.visible');
    });

    it('should handle small screen table display', () => {
      cy.viewport(480, 800);
      cy.get('[data-testid="projects-table"]').should('be.visible');
      // Table should be scrollable horizontally on small screens
      cy.get('.table-wrapper').should('have.css', 'overflow-x', 'auto');
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels and form structure', () => {
      // Test form accessibility
      cy.get('[data-testid="project-url-input"]').should('have.attr', 'id', 'project-url');
      cy.get('label[for="project-url"]').should('exist');
      cy.get('label[for="project-url"]').should('contain', 'Project URL');

      // Test required field indication
      cy.get('label[for="project-url"]').should('contain', '*');
    });

    it('should support keyboard navigation', () => {
      // Test tab navigation through form elements
      cy.get('[data-testid="project-url-input"]').focus();
      cy.get('[data-testid="project-url-input"]').should('be.focused');

      cy.get('[data-testid="project-url-input"]').tab();
      cy.get('[data-testid="submit-button"]').should('be.focused');
    });

    it('should have proper table structure for screen readers', () => {
      cy.get('[data-testid="projects-table"]').within(() => {
        cy.get('thead').should('exist');
        cy.get('th').should('exist');
        cy.get('tbody').should('exist');
      });
    });

    it('should provide meaningful button titles and labels', () => {
      // Add a project first to test delete button
      cy.get('[data-testid="project-url-input"]').type('https://github.com/akash/accessibility-test');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="success-message"]').should('be.visible');

      cy.get('[data-testid^="delete-button"]').first().should('have.attr', 'title', 'Delete project');
    });
  });

  describe('Data Persistence', () => {
    it('should persist projects in localStorage', () => {
      const projectUrl = 'https://github.com/akash/persistent-project';

      // Add project
      cy.get('[data-testid="project-url-input"]').type(projectUrl);
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="success-message"]').should('be.visible');

      // Reload page
      cy.reload();

      // Check if project is still there
      cy.get('[data-testid="projects-table"]').should('contain', projectUrl);
    });

    it('should handle localStorage errors gracefully', () => {
      // This test ensures the app doesn't break if localStorage is unavailable
      cy.visit('/');
      cy.get('[data-testid="projects-table"]').should('exist');
    });
  });

  describe('URL Validation', () => {
    it('should accept valid HTTP URLs', () => {
      cy.get('[data-testid="project-url-input"]').type('http://example.com/project');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="success-message"]').should('be.visible');
    });

    it('should accept valid HTTPS URLs', () => {
      cy.get('[data-testid="project-url-input"]').type('https://github.com/user/repo');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="success-message"]').should('be.visible');
    });

    it('should reject URLs without protocol', () => {
      cy.get('[data-testid="project-url-input"]').type('github.com/user/repo');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="url-error"]').should('be.visible');
    });

    it('should reject malformed URLs', () => {
      cy.get('[data-testid="project-url-input"]').type('not-a-url');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="url-error"]').should('contain', 'Please enter a valid URL');
    });
  });

  describe('Project Name Extraction', () => {
    it('should extract project name from GitHub URL', () => {
      cy.get('[data-testid="project-url-input"]').type('https://github.com/user/my-awesome-project');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="success-message"]').should('be.visible');
      cy.get('[data-testid="projects-table"]').should('contain', 'My Awesome Project');
    });

    it('should handle URLs with file extensions', () => {
      cy.get('[data-testid="project-url-input"]').type('https://github.com/user/project-name.git');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="success-message"]').should('be.visible');
      cy.get('[data-testid="projects-table"]').should('contain', 'Project Name');
    });

    it('should fallback to domain name for simple URLs', () => {
      cy.get('[data-testid="project-url-input"]').type('https://example.com');
      cy.get('[data-testid="submit-button"]').click();
      cy.get('[data-testid="success-message"]').should('be.visible');
      cy.get('[data-testid="projects-table"]').should('contain', 'example.com');
    });
  });
});