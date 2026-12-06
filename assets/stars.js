// Спокойное звёздное небо. Без анимации при «уменьшить движение» и на печати.
(function () {
  var canvas = document.getElementById('stars');
  if (!canvas || !canvas.getContext) return;
  var context = canvas.getContext('2d');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stars = [];
  var ratio = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    var count = Math.round((innerWidth * innerHeight) / 9000);
    stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.2 + 0.2,
        a: Math.random() * 0.6 + 0.2, s: Math.random() * 0.00006 + 0.00001, t: Math.random() * Math.PI * 2 });
    }
    draw(0);
  }

  function draw(time) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (var i = 0; i < stars.length; i++) {
      var star = stars[i];
      var y = still ? star.y : (star.y + time * star.s) % 1;
      var alpha = still ? star.a : star.a * (0.75 + 0.25 * Math.sin(star.t + time / 1400));
      context.globalAlpha = alpha;
      context.fillStyle = '#dfe8ff';
      context.beginPath();
      context.arc(star.x * canvas.width, y * canvas.height, star.r * ratio, 0, Math.PI * 2);
      context.fill();
    }
  }

  function loop(time) { draw(time); requestAnimationFrame(loop); }

  addEventListener('resize', resize);
  resize();
  if (!still) requestAnimationFrame(loop);
})();
