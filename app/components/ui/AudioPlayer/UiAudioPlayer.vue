<template>
  <fieldset
    class="ui_audio_player"
    :aria-label="props.label"
  >
    <audio
      hidden
      preload="none"
      :key="props.src"
      ref="audioRef"
      :src="props.src"
      @durationchange="__syncDuration"
      @ended="__stop"
      @error="__fail"
      @loadedmetadata="__onMetadata"
      @pause="__stop"
      @play="__onPlay"
      @playing="isBuffering = false"
      @timeupdate="__syncTime"
      @waiting="isBuffering = true"
    />
    <div class="controls">
      <UiButton
        class="play_button"
        no-background
        square
        :aria-label="hasError ? t('retry') : isPlaying ? t('pause') : t('play')"
        :icon="{
          icon: isPlaying ? 'pause' : 'play_arrow',
        }"
        :is-loading="isStarting"
        :size="'--s-19'"
        :title="hasError ? t('retry') : isPlaying ? t('pause') : t('play')"
        @click="__toggle"
      />
      <div class="timeline">
        <label
          class="a11y_visible"
          :for="seekId"
          >{{
            t("seek")
          }}</label
        >
        <input
          class="seek"
          step="0.1"
          type="range"
          :aria-valuetext="
            t('position', {
              current: __formatTime(currentTime),
              duration: durationLabel,
            })
          "
          :disabled="duration === 0 || hasError"
          :id="seekId"
          :max="duration || 1"
          :min="0"
          :style="{
            '--audio-progress': `${progress}%`,
          }"
          :value="currentTime"
          @change="__commitSeek"
          @input="__seek"
        >
        <div class="details">
          <span class="time text_small">
            {{ __formatTime(currentTime) }}
            / {{ durationLabel }}
          </span>
          <UiButton
            class="speed_button"
            no-background
            :aria-label="
              t('speed', {
                rate: rateLabel,
              })
            "
            :size="'--s-12'"
            :title="
              t('nextSpeed', {
                rate: nextRateLabel,
              })
            "
            @click="__cycleRate"
          >
            <span class="text_small">{{ rateLabel }}</span>
          </UiButton>
        </div>
      </div>
    </div>
    <p
      class="error text_small"
      role="alert"
      v-if="hasError"
    >
      {{ t("error") }}
    </p>
    <span
      class="a11y_visible"
      role="status"
      >{{
        isBuffering && !hasError ? t("loading") : ""
      }}</span
    >
  </fieldset>
</template>

<i18n
  lang="json"
  src="./UiAudioPlayer.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  onBeforeUnmount,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
} from "vue";
import { useI18n } from "#imports";

import UiButton from "~/components/ui/Button/UiButton.vue";

const props = defineProps<{
  src: string;
  label: string;
}>();
const emit = defineEmits<{
  play: [];
  pause: [];
  seek: [];
  rateChange: [];
}>();
const { t, locale } = useI18n({
  useScope: "local",
});
const audioRef = useTemplateRef<HTMLAudioElement>("audioRef");
const seekId = useId();
const currentTime = shallowRef(0);
const duration = shallowRef(0);
const playbackRate = shallowRef(1);
const isPlaying = shallowRef(false);
const isStarting = shallowRef(false);
const isBuffering = shallowRef(false);
const hasError = shallowRef(false);
let alive = true;
let seekChanged = false;

const RATE_VALUES = [
  1,
  1.25,
  1.5,
  2,
];
const nextRate = computed(
  () =>
    RATE_VALUES[
      (RATE_VALUES.indexOf(playbackRate.value) + 1) % RATE_VALUES.length
    ] ?? 1,
);
const rateLabel = computed(() => __formatRate(playbackRate.value));
const nextRateLabel = computed(() => __formatRate(nextRate.value));
const durationLabel = computed(() =>
  duration.value > 0 ? __formatTime(duration.value) : "--:--",
);
const progress = computed(() =>
  duration.value > 0
    ? Math.min(100, (currentTime.value / duration.value) * 100)
    : 0,
);

function __formatTime(value: number) {
  const seconds = Math.max(0, Math.floor(value));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const tail = String(seconds % 60).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${tail}`
    : `${minutes}:${tail}`;
}

function __formatRate(value: number) {
  return `${new Intl.NumberFormat(locale.value).format(value)}×`;
}

function __syncTime() {
  const value = audioRef.value?.currentTime ?? 0;
  currentTime.value = Number.isFinite(value) ? value : 0;
}

function __syncDuration() {
  const value = audioRef.value?.duration ?? 0;
  duration.value = Number.isFinite(value) && value > 0 ? value : 0;
}

function __onMetadata() {
  __syncDuration();
  if (audioRef.value) {
    audioRef.value.playbackRate = playbackRate.value;
  }
}

function __onPlay() {
  isPlaying.value = true;
  emit("play");
}

function __stop() {
  isPlaying.value = false;
  isBuffering.value = false;
}

function __fail() {
  hasError.value = true;
  isStarting.value = false;
  __stop();
}

async function __toggle() {
  const audio = audioRef.value;
  if (!audio || isStarting.value) {
    return;
  }
  if (!audio.paused) {
    audio.pause();
    emit("pause");
    return;
  }
  if (hasError.value) {
    audio.load();
  }
  hasError.value = false;
  isStarting.value = true;
  isBuffering.value = true;
  try {
    await audio.play();
  } catch {
    if (alive && audioRef.value === audio) {
      __fail();
    }
  } finally {
    if (alive && audioRef.value === audio) {
      isStarting.value = false;
    }
  }
}

function __seek(event: Event) {
  const input = event.target;
  const audio = audioRef.value;
  if (
    !(input instanceof HTMLInputElement && audio) ||
    duration.value === 0 ||
    hasError.value
  ) {
    return;
  }
  const value = Math.min(duration.value, Math.max(0, input.valueAsNumber));
  if (!Number.isFinite(value) || value === audio.currentTime) {
    return;
  }
  audio.currentTime = value;
  currentTime.value = value;
  seekChanged = true;
}

function __commitSeek() {
  if (seekChanged) {
    seekChanged = false;
    emit("seek");
  }
}

function __cycleRate(event: MouseEvent) {
  const audio = audioRef.value;
  if (!audio) {
    return;
  }
  const rate = nextRate.value;
  audio.playbackRate = rate;
  playbackRate.value = rate;
  emit("rateChange");
  if (event.detail === 0 && event.currentTarget instanceof HTMLButtonElement) {
    event.currentTarget.focus();
  }
}

function __release() {
  const audio = audioRef.value;
  if (audio) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }
}

watch(
  () => props.src,
  () => {
    __release();
    currentTime.value = 0;
    duration.value = 0;
    playbackRate.value = 1;
    hasError.value = false;
    isStarting.value = false;
    seekChanged = false;
    __stop();
  },
  {
    flush: "pre",
  },
);

onBeforeUnmount(() => {
  alive = false;
  __release();
});
</script>

<style scoped>
.ui_audio_player {
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: var(--s-6) var(--s-7);
  color: var(--plt-neutral-text-default);
  background: var(--ui-container-bg);
  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--br-3);

  .controls {
    display: flex;
    gap: var(--s-7);
    align-items: center;
    .play_button {
      flex-shrink: 0;
      border-radius: 50%;
    }
    .timeline {
      flex: 1;
      min-width: 0;
      .details {
        display: flex;
        flex-wrap: wrap;
        gap: var(--s-3) var(--s-5);
        align-items: center;
        justify-content: space-between;
        .time {
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
          opacity: 0.7;
        }
        .speed_button {
          flex: 0 0 auto;
          width: auto;
          min-width: var(--s-17);
          font-variant-numeric: tabular-nums;
        }
      }
    }
  }

  .seek {
    --track-fill: linear-gradient(
      to right,
      var(--plt-neutral-text-default) var(--audio-progress),
      var(--plt-neutral-border-default) var(--audio-progress)
    );
    display: block;
    width: 100%;
    height: var(--s-11);
    margin: 0;
    padding: 0;
    appearance: none;
    cursor: pointer;
    background: transparent;
    &::-webkit-slider-runnable-track {
      height: var(--s-3);
      background: var(--track-fill);
      border-radius: var(--br-1);
    }
    &::-moz-range-track {
      height: var(--s-3);
      background: var(--track-fill);
      border-radius: var(--br-1);
    }
    &::-webkit-slider-thumb {
      width: var(--s-7);
      height: var(--s-7);
      margin-top: calc((var(--s-3) - var(--s-7)) / 2);
      appearance: none;
      background: var(--plt-neutral-text-default);
      border: 0;
      border-radius: 50%;
    }
    &::-moz-range-thumb {
      width: var(--s-7);
      height: var(--s-7);
      background: var(--plt-neutral-text-default);
      border: 0;
      border-radius: 50%;
    }
    &:disabled {
      cursor: default;
      opacity: 0.45;
    }
    &:focus-visible {
      border-radius: var(--br-2);
      outline: var(--outline-1) solid var(--plt-neutral-border-focus);
    }
  }

  .error {
    margin-top: var(--s-5);
    color: var(--status-error);
  }
}
</style>
