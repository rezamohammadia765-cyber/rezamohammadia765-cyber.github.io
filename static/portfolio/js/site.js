/* RZ site: thumbnails, video players, work tabs and the booking form. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* YouTube answers with a tiny grey picture when a size doesn't exist. */
  $$('img[data-fallback]').forEach((img) => {
    const check = () => {
      if (img.naturalWidth > 120 || !img.dataset.fallback) return;
      img.src = img.dataset.fallback;
      delete img.dataset.fallback;
    };
    img.addEventListener('load', check);
    img.addEventListener('error', check);
    if (img.complete && img.currentSrc) check();
  });

  const player = (src, title) => {
    const frame = document.createElement('iframe');
    frame.src = src;
    frame.title = title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    return frame;
  };

  const clip = (src) => {
    const video = document.createElement('video');
    video.src = src;
    video.playsInline = true;
    return video;
  };

  /* A click opens the video large, with sound. It loads only then, so the page stays fast. */
  const cinema = document.createElement('dialog');
  cinema.className = 'cinema';
  cinema.innerHTML = '<div class="show"></div><p></p><button type="button" class="button">Close</button>';
  document.body.append(cinema);
  /* The event comes a moment late: by then another video may already be open. */
  cinema.addEventListener('close', () => {
    if (!cinema.open) $('.show', cinema).replaceChildren();
  });
  cinema.addEventListener('click', (e) => {
    if (e.target === cinema || e.target.closest('button')) cinema.close();
  });
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a.video');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    $$('video').forEach((v) => v.pause());
    const { embed, title } = link.dataset;
    let view;
    if (embed) {
      view = player(`${embed}&autoplay=1`, title);
      if (link.closest('.vertical')) view.className = 'tall';
    } else {
      view = clip(link.href);
      view.controls = true;
      view.setAttribute('aria-label', title);
    }
    $('.show', cinema).replaceChildren(view);
    $('p', cinema).textContent = title;
    cinema.showModal();
    if (!embed) view.play().catch(() => {});
    view.focus();
  });

  /* Uploaded videos play silently under the mouse. */
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    $$('a.video[data-file]').forEach((link) => {
      let timer;
      let preview;
      link.addEventListener('pointerenter', () => {
        timer = setTimeout(() => {
          preview = clip(link.href);
          preview.className = 'preview';
          preview.muted = true;
          preview.loop = true;
          preview.addEventListener('playing', () => preview.classList.add('on'), { once: true });
          $('svg', link).before(preview);
          preview.play().catch(() => {});
        }, 180);
      });
      link.addEventListener('pointerleave', () => {
        clearTimeout(timer);
        preview?.pause();
        preview?.remove();
      });
    });
  }

  /* The paper layers behind the headline shift a little with the mouse. */
  const hero = $('.hero');
  if (hero && matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    hero.addEventListener('pointermove', (e) => {
      hero.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3));
      hero.style.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3));
    }, { passive: true });
  }

  /* Showreel file: plays silently while on screen, from the start with sound after a click. */
  const screen = $('[data-reel]');
  if (screen) {
    const video = $('video', screen);
    const button = $('button', screen);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
    let sound = false;
    video.controls = false;
    video.muted = true;
    button.hidden = false;
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
      else if (!calm && !sound) video.play().catch(() => {});
    }, { threshold: 0.1 }).observe(screen);
    button.addEventListener('click', () => {
      sound = true;
      video.muted = false;
      video.loop = false;
      video.controls = true;
      screen.classList.add('open');
      video.currentTime = 0;
      button.remove();
      video.play().catch(() => {});
      video.focus();
    });
  }

  /* Showreel on YouTube, when a link is set in the admin. */
  const reel = $('[data-showreel]');
  if (reel) {
    const id = reel.dataset.showreel;
    const base = `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0&autoplay=1`;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const watcher = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        if ($('iframe', reel)) return;
        const frame = player(`${base}&mute=1&loop=1&playlist=${id}&controls=0`, 'Showreel, silent preview');
        frame.className = 'silent';
        frame.tabIndex = -1;
        $('img', reel).after(frame);
      }, { rootMargin: '200px' });
      watcher.observe(reel);
    }
    $('button', reel).addEventListener('click', () => {
      const frame = player(base, 'Showreel');
      reel.replaceChildren(frame);
      frame.focus();
    });
  }

  /* Work tabs. Without JavaScript every category is simply listed. */
  const list = $('.tabs');
  if (list) {
    const tabs = $$('[role="tab"]', list);
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        panel.hidden = !on;
      });
      if (focus) tab.focus();
      const left = tab.offsetLeft - list.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
      list.scrollTo({ left });
    };
    list.hidden = false;
    list.closest('.work').classList.add('tabbed');
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        select(tabs[(next + tabs.length) % tabs.length], true);
      });
    });
    select(tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0]);
  }

  /* Booking form */
  const form = $('.book form');
  if (form) {
    const status = $('.status', form);
    const done = $('.done', form);
    const types = $$('[name="project_type"]', form);
    const button = $('button', form);

    /* One or two types: at least one is needed, and two is the most. */
    const checkTypes = () => {
      const count = types.filter((t) => t.checked).length;
      types.forEach((t) => { t.disabled = count >= 2 && !t.checked; });
      types[0].setCustomValidity(count ? '' : 'Please pick the type of video.');
    };
    types.forEach((t) => t.addEventListener('change', checkTypes));
    checkTypes();

    const clearErrors = () => {
      $$('.field-error', form).forEach((n) => n.remove());
      $$('[aria-invalid]', form).forEach((n) => {
        n.removeAttribute('aria-invalid');
        n.removeAttribute('aria-describedby');
      });
    };
    const showErrors = (errors) => Object.entries(errors).forEach(([name, text], i) => {
      const field = document.getElementById({ project_type: 'f-type' }[name] || `f-${name}`);
      if (!field) return;
      const note = document.createElement('span');
      note.className = 'field-error';
      note.id = `${field.id}-error`;
      note.style.display = 'block';
      note.textContent = text;
      field.after(note);
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', note.id);
      if (i === 0) (field.matches('fieldset') ? types[0] : field).focus();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors();
      button.disabled = true;
      status.textContent = 'Sending…';
      try {
        const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
        const answer = await response.json();
        if (response.ok) {
          status.textContent = '';
          form.reset();
          checkTypes();
          form.classList.add('sent');
          const again = document.createElement('button');
          again.type = 'button';
          again.className = 'button';
          again.textContent = 'Write another';
          again.addEventListener('click', () => {
            form.classList.remove('sent');
            done.replaceChildren();
            form.elements.name.focus();
          });
          const stamp = document.createElement('b');
          stamp.textContent = 'Sent';
          const text = document.createElement('p');
          text.textContent = answer.message;
          done.replaceChildren(stamp, text, again);
        } else {
          status.textContent = answer.message;
          showErrors(answer.errors || {});
        }
      } catch {
        status.textContent = 'That didn’t go through. Please try again, or message me on LinkedIn.';
      } finally {
        button.disabled = false;
      }
    });
  }
})();
