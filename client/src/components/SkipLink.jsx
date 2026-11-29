import React from 'react';

/**
 * Accessible skip-to-content link for keyboard users.
 * Hidden offscreen until focused.
 */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="skip-link"
    >
      Skip to main content
    </a>
  );
}

export default SkipLink;
