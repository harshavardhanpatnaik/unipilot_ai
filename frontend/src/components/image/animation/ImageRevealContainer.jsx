import React from 'react';
import { OrganicPixelReveal } from './OrganicPixelReveal.jsx';

/**
 * Backward-compatible ImageRevealContainer
 * Points directly to the rock-solid, zero-freeze OrganicPixelReveal engine.
 */
export function ImageRevealContainer(props) {
  return <OrganicPixelReveal {...props} />;
}

export default ImageRevealContainer;
