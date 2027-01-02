type GreetingProps = {
  service: string;
  version: string;
};

export function Greeting({ service, version }: GreetingProps) {
  return (
    <header>
      <h1>Hello, World</h1>
      <p>2026/12/13 追記</p>
      <p>2027/01/02: Canary Test</p>
      <p>2027/01/02: BlueGreen Test</p>
      <p>2027/01/02: DORA Metrics</p>
      <p>2027/01/02: CloudEvent</p>
      <p>{service}</p>
      <p>バージョン: {version}</p>
    </header>
  );
}
