type GreetingProps = {
  service: string;
  version: string;
};

export function Greeting({ service, version }: GreetingProps) {
  return (
    <header>
      <h1>Hello, World</h1>
      <p>2026/12/13 追記</p>
      <p>{service}</p>
      <p>バージョン: {version}</p>
    </header>
  );
}
