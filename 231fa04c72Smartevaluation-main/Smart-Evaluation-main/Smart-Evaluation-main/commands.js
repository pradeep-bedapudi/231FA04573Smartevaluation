// ***********************************************
// This example commands.js shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************

// Custom command for tab navigation
Cypress.Commands.add('tab', { prevSubject: 'element' }, (subject, options) => {
  return cy.wrap(subject).trigger('keydown', { keyCode: 9, which: 9, ...options });
});

// Custom command to wait for element to be stable
Cypress.Commands.add('waitForStable', (selector, timeout = 5000) => {
  let previousContent = '';
  const startTime = Date.now();

  const checkStability = () => {
    return cy.get(selector).then($el => {
      const currentContent = $el.text();
      if (currentContent === previousContent || Date.now() - startTime > timeout) {
        return;
      }
      previousContent = currentContent;
      cy.wait(100).then(checkStability);
    });
  };

  return checkStability();
});

// Custom command to clear and type
Cypress.Commands.add('clearAndType', { prevSubject: 'element' }, (subject, text) => {
  return cy.wrap(subject).clear().type(text);
});