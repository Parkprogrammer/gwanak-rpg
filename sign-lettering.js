// Layout in the sign face's physical coordinates. pixelAspect is the width of a
// texture pixel on the wall divided by its height, including the atlas crop.
window.SignLettering = {
  contain(width, height, aspect) {
    const fittedWidth = Math.min(width, height * aspect);
    return [fittedWidth, fittedWidth / aspect];
  },

  line(ctx, text, x, y, maxWidth, pixelAspect = 1) {
    const advance = ctx.measureText(text).width;
    if (!advance) return;
    const fit = Math.min(1, maxWidth * pixelAspect / advance);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(fit / pixelAspect, fit);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
};
