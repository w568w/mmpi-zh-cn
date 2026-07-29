<script lang="ts">
  import {
    CategoryScale,
    Chart,
    Filler,
    Legend,
    LinearScale,
    LineController,
    LineElement,
    PointElement,
    Tooltip,
  } from "chart.js";
  import { onDestroy } from "svelte";

  import type { ScaleScore } from "../types";

  export let scores: ScaleScore[];
  export let title: string;

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;

  Chart.register(
    CategoryScale,
    LinearScale,
    LineController,
    LineElement,
    PointElement,
    Filler,
    Legend,
    Tooltip,
  );

  function renderChart() {
    chart?.destroy();
    const values = scores.map((score) => score.tScore);
    const minimum = Math.min(
      30,
      ...values.map((value) => Math.floor(value / 10) * 10 - 10),
    );
    const maximum = Math.max(
      70,
      ...values.map((value) => Math.ceil(value / 10) * 10 + 10),
    );
    chart = new Chart(canvas, {
      type: "line",
      data: {
        labels: scores.map((score) => score.label),
        datasets: [
          {
            label: "T 分",
            data: values,
            borderColor: "#087e9d",
            backgroundColor: "rgba(8, 126, 157, 0.08)",
            pointBackgroundColor: "#ffffff",
            pointBorderColor: "#087e9d",
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            borderWidth: 2,
            tension: 0.16,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? false
          : { duration: 180 },
        scales: {
          y: {
            min: minimum,
            max: maximum,
            grid: {
              color: (context) =>
                context.tick.value === 50 ? "#a1a1aa" : "#e4e4e7",
            },
            ticks: { stepSize: 10, color: "#71717a" },
          },
          x: {
            grid: { display: false },
            ticks: { color: "#3f3f46", maxRotation: 0 },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => `T 分 ${Number(context.raw).toFixed(2)}`,
            },
          },
        },
      },
    });
  }

  $: if (canvas && scores) renderChart();
  onDestroy(() => chart?.destroy());
</script>

<div class="chart-frame" role="img" aria-label={`${title} T 分剖面图`}>
  <canvas bind:this={canvas}></canvas>
</div>
