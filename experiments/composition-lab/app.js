(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  $$('.guide-toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const figure = button.closest('.photo');
      const visible = button.getAttribute('aria-pressed') === 'true';
      button.setAttribute('aria-pressed', String(!visible));
      button.setAttribute('aria-label', `${visible ? 'Show' : 'Hide'} guides for ${button.closest('.lesson').querySelector('h2').textContent.replace(/\.$/, '').toLowerCase()}`);
      button.querySelector('span').textContent = visible ? 'Show guides' : 'Hide guides';
      figure.classList.toggle('guides-on', !visible);
    });
  });

  const chapterLinks = $$('.chapter-nav a');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        chapterLinks.forEach((link) => {
          if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-25% 0px -60% 0px' });
    $$('.lesson').forEach((lesson) => observer.observe(lesson));
  }

  const stage = $('#viewfinder-stage');
  const subject = $('#subject');
  const grid = $('#finder-grid');
  const gridToggle = $('#grid-toggle');
  const flip = $('#flip-subject');
  const presetButtons = $$('.finder-presets button');
  const placement = $('#feedback-placement');
  const thirds = $('#feedback-thirds');
  const lead = $('#feedback-lead');
  const space = $('#feedback-space');
  const summary = $('#finder-summary');
  let position = { x: 600, y: 515 };
  let facing = 'right';
  let dragging = false;
  let moved = false;
  let activePointer = null;
  let startPointer = null;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const update = () => {
    const x = position.x / 1200 * 100;
    const y = position.y / 700 * 100;
    subject.setAttribute('transform', `translate(${position.x} ${position.y})`);
    subject.querySelector('.subject-body').setAttribute('transform', facing === 'left' ? 'scale(-1 1)' : 'scale(1 1)');
    const nearThird = Math.abs(x - 33.33) <= 8 || Math.abs(x - 66.67) <= 8;
    const nearVerticalThird = Math.abs(y - 33.33) <= 10 || Math.abs(y - 66.67) <= 10;
    let positionText = 'Centered';
    if (x < 42) positionText = 'Off-center left';
    else if (x > 58) positionText = 'Off-center right';
    placement.textContent = positionText;
    thirds.textContent = nearThird ? (nearVerticalThird ? 'On a thirds crossing' : 'Near a thirds line') : 'Not on a third';
    const ahead = facing === 'right' ? 100 - x : x;
    const behind = facing === 'right' ? x : 100 - x;
    lead.textContent = ahead < 20 ? 'Tight / little room' : ahead > 55 ? 'Lots of room ahead' : 'Room to look into';
    if (Math.abs(x - 50) <= 7) space.textContent = 'Balanced';
    else space.textContent = x < 50 ? 'More room on the right' : 'More room on the left';
    const leadDirection = facing === 'right' ? 'right' : 'left';
    let message;
    if (ahead < 20) message = `The figure is close to the ${leadDirection} edge and faces it. That can feel tense; move it back or flip it for more lead room.`;
    else if (nearThird && nearVerticalThird) message = `The figure is near a thirds crossing. This is a useful starting point for an off-center, balanced frame; it faces ${leadDirection}.`;
    else if (nearThird) message = `The figure sits near a vertical third. The open side gives it breathing room; it faces ${leadDirection}.`;
    else if (positionText === 'Centered') message = 'Centered: the figure is in the middle. Move it to a third to change the balance.';
    else message = `The figure is off-center with more space ${x < 50 ? 'on the right' : 'on the left'}. ${ahead > behind ? 'It faces into the larger open area.' : 'It faces toward the nearer edge.'}`;
    if (y < 30) message += ' Placing it high can make the foreground feel bigger.';
    if (y > 82) message += ' Placing it low can make the sky feel bigger.';
    summary.textContent = message;
    presetButtons.forEach((button) => button.setAttribute('aria-pressed', String(Math.abs(x - Number(button.dataset.position)) < 2)));
  };

  const pointerPosition = (event) => {
    const rect = stage.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width * 1200, y: (event.clientY - rect.top) / rect.height * 700 };
  };
  const setPosition = (point) => {
    position = { x: clamp(point.x, 85, 1115), y: clamp(point.y, 120, 645) };
    update();
  };
  const movePointer = (event) => {
    if (!dragging || event.pointerId !== activePointer) return;
    if (startPointer && (Math.abs(event.clientX - startPointer.x) > 3 || Math.abs(event.clientY - startPointer.y) > 3)) moved = true;
    if (moved) setPosition(pointerPosition(event));
  };
  const stopPointer = (event) => {
    if (event.pointerId !== activePointer) return;
    dragging = false;
    activePointer = null;
    subject.classList.remove('dragging');
  };
  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    dragging = true;
    moved = false;
    activePointer = event.pointerId;
    startPointer = { x: event.clientX, y: event.clientY };
    subject.classList.add('dragging');
    stage.setPointerCapture(event.pointerId);
    const point = pointerPosition(event);
    if (Math.hypot(point.x - position.x, point.y - (position.y - 35)) > 82) {
      moved = true;
      setPosition(point);
    }
  });
  stage.addEventListener('pointermove', movePointer);
  stage.addEventListener('pointerup', stopPointer);
  stage.addEventListener('pointercancel', stopPointer);
  stage.addEventListener('lostpointercapture', () => { dragging = false; activePointer = null; subject.classList.remove('dragging'); });
  stage.setAttribute('tabindex', '0');
  stage.setAttribute('aria-label', 'Interactive viewfinder. Use the arrow keys to move the figure, or use the position buttons.');
  stage.addEventListener('keydown', (event) => {
    const step = event.shiftKey ? 75 : 25;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (!moves[event.key]) return;
    event.preventDefault();
    setPosition({ x: position.x + moves[event.key][0], y: position.y + moves[event.key][1] });
  });
  presetButtons.forEach((button) => button.addEventListener('click', () => setPosition({ x: 1200 * Number(button.dataset.position) / 100, y: 515 })));
  flip.addEventListener('click', () => {
    facing = facing === 'right' ? 'left' : 'right';
    flip.setAttribute('aria-pressed', String(facing === 'left'));
    flip.setAttribute('aria-label', `Face the subject ${facing === 'right' ? 'left' : 'right'}`);
    flip.querySelector('span').textContent = `Face ${facing === 'right' ? 'left' : 'right'}`;
    update();
  });
  gridToggle.addEventListener('click', () => {
    const visible = gridToggle.getAttribute('aria-pressed') === 'true';
    gridToggle.setAttribute('aria-pressed', String(!visible));
    gridToggle.querySelector('span').textContent = visible ? 'Grid off' : 'Grid on';
    grid.classList.toggle('hidden', visible);
  });
  $('#reset-finder').addEventListener('click', () => {
    facing = 'right';
    flip.setAttribute('aria-pressed', 'false');
    flip.setAttribute('aria-label', 'Face the subject left');
    flip.querySelector('span').textContent = 'Face left';
    grid.classList.remove('hidden');
    gridToggle.setAttribute('aria-pressed', 'true');
    gridToggle.querySelector('span').textContent = 'Grid on';
    setPosition({ x: 600, y: 515 });
  });
  update();

  const quiz = [
    { image: 'assets/photos/quiz-road.jpg', alt: 'A straight road and its painted lines lead to a single distant point on Route 66', credit: 'Dietmar Rabich / Wikimedia Commons', source: 'https://commons.wikimedia.org/wiki/File:Amboy_(California,_USA),_Hist._Route_66_--_2012_--_5705.jpg', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', question: 'What pulls your eye straight into this frame?', options: ['Negative space', 'Leading lines', 'Repetition'], answer: 1, explanation: 'The road edges and painted center line lead your eye toward the distant point. The road is the guide.' },
    { image: 'assets/photos/quiz-spiral.jpg', alt: 'A spiral staircase repeats the same curved steps around a central opening', credit: 'Fabian Fauth', source: 'https://unsplash.com/photos/RiWvn39cZSQ', license: 'Unsplash License', licenseUrl: 'https://unsplash.com/license', question: 'What gives this staircase its rhythm?', options: ['Repetition', 'Figure and scale', 'Frame within a frame'], answer: 0, explanation: 'The steps repeat in a regular pattern. That rhythm is stronger than the empty center or the overall shape.' },
    { image: 'assets/photos/quiz-frame.jpg', alt: 'A series of pale stone arches frames the open passage beyond in an ancient theatre', credit: 'Georgii Eletskikh', source: 'https://unsplash.com/photos/ancient-stone-arches-form-a-long-corridor-f3FDDbA2YkA', license: 'Unsplash License', licenseUrl: 'https://unsplash.com/license', question: 'What makes the far opening feel like a picture inside a picture?', options: ['Triangle composition', 'Negative space', 'Frame within a frame'], answer: 2, explanation: 'The nearer arches surround the more distant openings. Those layers make a frame inside the bigger frame.' }
  ];
  const quizImage = $('#quiz-image');
  const quizCredit = $('#quiz-credit');
  const quizCount = $('#quiz-count');
  const quizQuestion = $('#quiz-question');
  const quizOptions = $('#quiz-options');
  const quizFeedback = $('#quiz-feedback');
  const quizNext = $('#quiz-next');
  let questionIndex = 0;
  let answered = false;
  let score = 0;

  function quizRender() {
    const current = quiz[questionIndex];
    quizImage.src = current.image;
    quizImage.alt = current.alt;
    quizCredit.replaceChildren();
    quizCredit.append('Photo: ');
    const source = document.createElement('a');
    source.href = current.source; source.target = '_blank'; source.rel = 'noopener noreferrer'; source.textContent = current.credit;
    quizCredit.append(source, ' / ');
    const license = document.createElement('a');
    license.href = current.licenseUrl; license.target = '_blank'; license.rel = 'noopener noreferrer'; license.textContent = current.license;
    quizCredit.append(license);
    quizCount.textContent = `${String(questionIndex + 1).padStart(2, '0')} / 03`;
    quizQuestion.textContent = current.question;
    quizOptions.replaceChildren();
    current.options.forEach((option, index) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'quiz-option';
      const letter = document.createElement('b'); letter.textContent = String.fromCharCode(65 + index);
      const text = document.createElement('span'); text.textContent = option;
      const mark = document.createElement('span'); mark.className = 'option-mark'; mark.setAttribute('aria-hidden', 'true'); mark.textContent = '✓';
      button.append(letter, text, mark);
      button.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const correct = index === current.answer;
        if (correct) score++;
        $$('.quiz-option', quizOptions).forEach((item, itemIndex) => {
          item.disabled = true;
          if (itemIndex === current.answer) { item.classList.add('correct'); item.querySelector('.option-mark').textContent = '✓'; }
          else if (itemIndex === index) { item.classList.add('wrong'); item.querySelector('.option-mark').textContent = '×'; }
        });
        quizFeedback.className = `quiz-feedback ${correct ? 'correct' : 'wrong'}`;
        quizFeedback.textContent = `${correct ? 'That’s it. ' : 'Not quite. '}${current.explanation}`;
        quizNext.disabled = false;
      });
      quizOptions.append(button);
    });
    quizFeedback.className = 'quiz-feedback';
    quizFeedback.textContent = 'Choose the idea that stands out most.';
    quizNext.disabled = true;
    quizNext.firstChild.textContent = questionIndex === quiz.length - 1 ? 'See my score ' : 'Next photo ';
    answered = false;
  }

  function quizFinish() {
    quizCount.textContent = '03 / 03';
    quizQuestion.textContent = score === 3 ? 'You have an eye for this.' : score === 2 ? 'You’re seeing the frame.' : 'Keep looking. It gets easier.';
    quizOptions.replaceChildren();
    quizFeedback.className = 'quiz-feedback correct';
    quizFeedback.textContent = `You spotted ${score} of 3 techniques. ${score === 3 ? 'Now try making one of them happen in a photo of your own.' : 'The more you look, the easier these choices become. Try again or return to the guide.'}`;
    quizNext.disabled = false;
    quizNext.firstChild.textContent = 'Try again ';
  }

  quizNext.addEventListener('click', () => {
    if (questionIndex === quiz.length) {
      questionIndex = 0; score = 0; quizRender(); return;
    }
    if (!answered) return;
    questionIndex++;
    if (questionIndex === quiz.length) quizFinish();
    else quizRender();
  });
  quizRender();
})();
