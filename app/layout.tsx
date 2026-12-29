import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./style.css";
export const metadata={title:"Chassé · Asset library",description:"Reusable presentation components, animations and writing skills for Chassé Studio."};
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
