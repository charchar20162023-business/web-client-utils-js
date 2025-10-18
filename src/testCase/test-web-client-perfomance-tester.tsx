import WebClientPerformanceTester from "../service/web-client-perfomance-tester";

const webClientPerfomanceTester = new WebClientPerformanceTester({
  onBefore: () => {
    console.log("웹 클라이언트 성능 테스트 시작 전 작업 수행");
  },
  // benchmarkFn: {
  //   cpu: async () => {
  //     // CPU 벤치마크 작업 예시
  //     let total = 0;
  //     for (let i = 0; i < 1e7; i++) {
  //       total += Math.sqrt(i);
  //     }
  //     return total;
  //   },
  //   network: () => {
  //     // 네트워크 벤치마크 작업 예시
  //     return fetch("https://jsonplaceholder.typicode.com/posts")
  //       .then((response) => response.json())
  //       .then((data) => data.length);
  //   },
  // },
  onComplete: (result) => {
    /**
     * @example
     * {
     *   hardware: {
     *     score: "high",
     *     hardwareConcurrency: 8
     *   },
     *   network: {
     *     score: "middle",
     *     effectiveType: "3g",
     *     downlink: 10
     *   }
     * }
     */
    console.log("웹 클라이언트 성능 테스트 완료:", result);
  },
});

export default function TestWebClientPerfomanceTester() {
  return (
    <button
      onClick={() => {
        Promise.resolve(
          webClientPerfomanceTester.runTest({ benchmark: true })
        ).then(() => console.log("모든 작업 완료"));
      }}
    >
      테스트 실행: webClientPerfomanceTester
    </button>
  );
}
