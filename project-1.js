const characters = {
  dojji: {
    name: '도찌',
    description: '[임의 설명]',
    avatar: null,
    portrait: null,
    portraitAlt: '둥근 귀와 볼의 흉터가 있는 회색 캐릭터 도찌',
  },
  dopnyang: {
    name: '돕냥',
    description: '[임의 설명]',
    avatar: null,
    portrait: null,
    portraitAlt: '체크 나비넥타이를 매고 가방을 멘 고양이 돕냥',
  },
  tamnyang: {
    name: '탐냥',
    description: '[임의 설명]',
    avatar: null,
    portrait: null,
    portraitAlt: '체크 모자와 한쪽 안경을 쓰고 수첩을 든 고양이 탐냥',
  },
};

const nameHeading = document.querySelector('#character-name');
const description = document.querySelector('#character-description');
const imageStatus = document.querySelector('#character-image-status');
const buttons = document.querySelectorAll('.character-picker button');
const art = document.querySelector('.character-art');
let portrait;

function loadImage(src, alt, onLoad) {
  if (!src) return;

  const image = new Image();
  image.alt = alt;
  image.addEventListener('load', () => onLoad(image), { once: true });
  image.src = src;
}

function selectCharacter(button) {
  const character = characters[button.dataset.character];
  nameHeading.textContent = character.name;
  description.textContent = character.description;
  for (const option of buttons) {
    option.setAttribute('aria-pressed', String(option === button));
  }

  portrait?.remove();
  imageStatus.textContent = `${character.name} 이미지 준비 중`;
  imageStatus.hidden = false;
  loadImage(character.portrait, character.portraitAlt, (image) => {
    if (button.getAttribute('aria-pressed') !== 'true') return;

    portrait?.remove();
    art.append(image);
    portrait = image;
    imageStatus.hidden = true;
  });
}

for (const button of buttons) {
  const character = characters[button.dataset.character];
  loadImage(character.avatar, '', (image) => {
    button.querySelector('.character-avatar').replaceChildren(image);
  });
  button.addEventListener('click', () => selectCharacter(button));
}

selectCharacter(buttons[0]);
